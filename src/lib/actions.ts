"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { mondayFor } from "@/lib/utils";
import type { Ingredient, Recipe } from "@/lib/types";

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");
  return { supabase, user };
}

export async function login(formData: FormData) {
  const supabase = await createClient();
  const email = String(formData.get("email") || "");
  const password = String(formData.get("password") || "");
  const next = String(formData.get("next") || "/families");
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) redirect(`/login?message=${encodeURIComponent(error.message)}`);
  revalidatePath("/", "layout");
  redirect(next);
}

export async function signup(formData: FormData) {
  const supabase = await createClient();
  const email = String(formData.get("email") || "");
  const password = String(formData.get("password") || "");
  const fullName = String(formData.get("fullName") || "");
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName } },
  });
  if (error) redirect(`/login?message=${encodeURIComponent(error.message)}`);
  redirect("/login?message=Check your email to confirm your account.");
}

export async function createFamily(formData: FormData) {
  const { supabase } = await requireUser();
  const schema = z.object({
    name: z.string().min(1),
    description: z.string().optional(),
    parent_family_id: z.string().uuid().optional().or(z.literal("")),
  });
  const input = schema.parse({
    name: formData.get("name"),
    description: formData.get("description") || undefined,
    parent_family_id: formData.get("parent_family_id") || "",
  });

  const { data: familyId, error } = await supabase.rpc("create_family_with_admin", {
    family_name: input.name,
    family_description: input.description || null,
    parent_id: input.parent_family_id || null,
  });
  if (error) throw new Error(error.message);

  revalidatePath("/families");
  revalidatePath("/", "layout");
  redirect(`/families/${familyId}`);
}

export async function updateFamilySettings(familyId: string, formData: FormData) {
  const { supabase } = await requireUser();
  const { error } = await supabase
    .from("families")
    .update({
      name: String(formData.get("name") || ""),
      description: String(formData.get("description") || "") || null,
      lunch_servings: Number(formData.get("lunch_servings") || 4),
      dinner_servings: Number(formData.get("dinner_servings") || 4),
      meal_prep_email_day: Number(formData.get("meal_prep_email_day") || 0),
      meal_prep_email_time: String(formData.get("meal_prep_email_time") || "09:00"),
      timezone: String(formData.get("timezone") || "America/Los_Angeles"),
    })
    .eq("id", familyId);
  if (error) throw new Error(error.message);
  revalidatePath(`/families/${familyId}`);
  redirect(`/families/${familyId}`);
}

export async function createInvite(familyId: string, formData: FormData) {
  const { supabase, user } = await requireUser();
  const { error } = await supabase.from("family_invites").insert({
    family_id: familyId,
    email: String(formData.get("email") || ""),
    role: String(formData.get("role") || "member"),
    invited_by: user.id,
  });
  if (error) throw new Error(error.message);
  revalidatePath(`/families/${familyId}`);
}

export async function acceptInvite(token: string) {
  const { supabase, user } = await requireUser();
  const { data: invite, error } = await supabase
    .from("family_invites")
    .select("*")
    .eq("token", token)
    .single();
  if (error || !invite) throw new Error(error?.message || "Invite not found");

  const { error: memberError } = await supabase.from("family_members").upsert(
    {
      family_id: invite.family_id,
      user_id: user.id,
      role: invite.role,
    },
    { onConflict: "family_id,user_id" },
  );
  if (memberError) throw new Error(memberError.message);

  await supabase
    .from("family_invites")
    .update({ accepted_by: user.id, accepted_at: new Date().toISOString() })
    .eq("id", invite.id);
  redirect(`/families/${invite.family_id}`);
}

async function uploadRecipeImage(recipeId: string, file: File | null, name: string) {
  if (!file || file.size === 0) return null;
  const { supabase } = await requireUser();
  const ext = file.name.split(".").pop() || "jpg";
  const path = `recipes/${recipeId}/${name}-${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("recipe-images").upload(path, file, {
    contentType: file.type,
  });
  if (error) throw new Error(error.message);
  return path;
}

export async function createRecipe(familyId: string, formData: FormData) {
  const { supabase, user } = await requireUser();
  const mealPrepLunch = formData.get("meal_prep_lunch") === "on";
  const mealPrepDinner = formData.get("meal_prep_dinner") === "on";

  const { data: recipeId, error } = await supabase.rpc("create_recipe_for_family", {
    target_family_id: familyId,
    recipe_title: String(formData.get("title") || ""),
    recipe_description: String(formData.get("description") || "") || null,
    recipe_servings: Number(formData.get("servings") || 4),
    recipe_prep_minutes: formData.get("prep_minutes")
      ? Number(formData.get("prep_minutes"))
      : null,
    recipe_cook_minutes: formData.get("cook_minutes")
      ? Number(formData.get("cook_minutes"))
      : null,
    recipe_is_meal_prep: mealPrepLunch || mealPrepDinner,
    recipe_meal_prep_lunch: mealPrepLunch,
    recipe_meal_prep_dinner: mealPrepDinner,
  });
  if (error) throw new Error(error.message);

  const coverPath = await uploadRecipeImage(
    recipeId,
    formData.get("cover") as File | null,
    "cover",
  );
  if (coverPath) {
    await supabase.from("recipes").update({ cover_image_path: coverPath }).eq("id", recipeId);
  }

  type IngredientInput = { name: string; quantity: number | null; unit: string | null };
  const ingredientInput = JSON.parse(
    String(formData.get("ingredients_json") || "[]"),
  ) as IngredientInput[];
  const ingredients = ingredientInput
    .filter((row) => row.name?.trim())
    .map((row, index) => ({
      recipe_id: recipeId,
      name: row.name.trim(),
      quantity:
        row.quantity === null || row.quantity === undefined || Number.isNaN(row.quantity)
          ? null
          : row.quantity,
      unit: row.unit?.trim() || null,
      sort_order: index,
    }));
  if (ingredients.length) {
    const { error: ingredientError } = await supabase
      .from("recipe_ingredients")
      .insert(ingredients);
    if (ingredientError) throw new Error(ingredientError.message);
  }

  // Step images arrive as `step_image_<i>` keyed by the position of the step in
  // `steps_json` at submit time, so look them up with the same index.
  const stepInput = JSON.parse(String(formData.get("steps_json") || "[]")) as string[];
  const rows = [];
  let sortOrder = 0;
  for (let index = 0; index < stepInput.length; index++) {
    const instruction = (stepInput[index] || "").trim();
    if (!instruction) continue;
    const imagePath = await uploadRecipeImage(
      recipeId,
      formData.get(`step_image_${index}`) as File | null,
      `step-${sortOrder + 1}`,
    );
    rows.push({ recipe_id: recipeId, instruction, image_path: imagePath, sort_order: sortOrder });
    sortOrder++;
  }
  if (rows.length) {
    const { error: stepError } = await supabase.from("recipe_steps").insert(rows);
    if (stepError) throw new Error(stepError.message);
  }

  const shareFamilyIds = formData.getAll("share_family_ids").map(String).filter(Boolean);
  if (shareFamilyIds.length) {
    await supabase.from("recipe_family_shares").insert(
      shareFamilyIds.map((shareFamilyId) => ({
        recipe_id: recipeId,
        family_id: shareFamilyId,
        created_by: user.id,
      })),
    );
  }

  revalidatePath(`/families/${familyId}`);
  redirect(`/recipes/${recipeId}`);
}

export async function updateRecipe(recipeId: string, formData: FormData) {
  const { supabase } = await requireUser();
  const mealPrepLunch = formData.get("meal_prep_lunch") === "on";
  const mealPrepDinner = formData.get("meal_prep_dinner") === "on";

  const coverPath = await uploadRecipeImage(
    recipeId,
    formData.get("cover") as File | null,
    "cover",
  );

  const { data: recipe, error } = await supabase
    .from("recipes")
    .update({
      title: String(formData.get("title") || ""),
      description: String(formData.get("description") || "") || null,
      servings: Number(formData.get("servings") || 4),
      prep_minutes: formData.get("prep_minutes")
        ? Number(formData.get("prep_minutes"))
        : null,
      cook_minutes: formData.get("cook_minutes")
        ? Number(formData.get("cook_minutes"))
        : null,
      is_meal_prep: mealPrepLunch || mealPrepDinner,
      meal_prep_lunch: mealPrepLunch,
      meal_prep_dinner: mealPrepDinner,
      ...(coverPath ? { cover_image_path: coverPath } : {}),
    })
    .eq("id", recipeId)
    .select("family_id")
    .single();
  if (error) throw new Error(error.message);

  const ingredients = JSON.parse(String(formData.get("ingredients_json") || "[]")) as {
    name: string;
    quantity: number | null;
    unit: string | null;
  }[];
  await supabase.from("recipe_ingredients").delete().eq("recipe_id", recipeId);
  if (ingredients.length) {
    const { error: ingredientError } = await supabase.from("recipe_ingredients").insert(
      ingredients.map((ingredient, index) => ({
        ...ingredient,
        recipe_id: recipeId,
        sort_order: index,
      })),
    );
    if (ingredientError) throw new Error(ingredientError.message);
  }

  const existingStepImages = JSON.parse(String(formData.get("existing_step_images") || "[]")) as (
    | string
    | null
  )[];
  const steps = JSON.parse(String(formData.get("steps_json") || "[]")) as string[];
  await supabase.from("recipe_steps").delete().eq("recipe_id", recipeId);
  const stepRows = [];
  for (const [index, instruction] of steps.entries()) {
    const imagePath =
      (await uploadRecipeImage(
        recipeId,
        formData.get(`step_image_${index}`) as File | null,
        `step-${index + 1}`,
      )) || existingStepImages[index] || null;
    stepRows.push({ recipe_id: recipeId, instruction, sort_order: index, image_path: imagePath });
  }
  if (stepRows.length) {
    const { error: stepError } = await supabase.from("recipe_steps").insert(stepRows);
    if (stepError) throw new Error(stepError.message);
  }

  await supabase.from("recipe_family_shares").delete().eq("recipe_id", recipeId);
  const shareFamilyIds = formData.getAll("share_family_ids").map(String).filter(Boolean);
  if (shareFamilyIds.length) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    await supabase.from("recipe_family_shares").insert(
      shareFamilyIds.map((shareFamilyId) => ({
        recipe_id: recipeId,
        family_id: shareFamilyId,
        created_by: user!.id,
      })),
    );
  }

  revalidatePath(`/recipes/${recipeId}`);
  revalidatePath(`/families/${recipe.family_id}`);
  redirect(`/recipes/${recipeId}`);
}

export async function generateMealPrepPlan(familyId: string) {
  const { supabase, user } = await requireUser();
  const weekStart = mondayFor();

  const { data: family, error: familyError } = await supabase
    .from("families")
    .select("*")
    .eq("id", familyId)
    .single();
  if (familyError) throw new Error(familyError.message);

  const { data: recipes, error: recipeError } = await supabase
    .from("recipes")
    .select("*, recipe_ingredients(*)")
    .eq("is_meal_prep", true)
    .order("created_at", { ascending: false });
  if (recipeError) throw new Error(recipeError.message);

  const lunch = (recipes as (Recipe & { recipe_ingredients: Ingredient[] })[]).find(
    (recipe) => recipe.meal_prep_lunch,
  );
  const dinner = (recipes as (Recipe & { recipe_ingredients: Ingredient[] })[]).find(
    (recipe) => recipe.meal_prep_dinner && recipe.id !== lunch?.id,
  );

  const { data: plan, error: planError } = await supabase
    .from("meal_prep_plans")
    .upsert(
      { family_id: familyId, week_start: weekStart, created_by: user.id },
      { onConflict: "family_id,week_start" },
    )
    .select("id")
    .single();
  if (planError) throw new Error(planError.message);

  await supabase.from("meal_prep_plan_recipes").delete().eq("plan_id", plan.id);
  await supabase.from("meal_prep_plan_ingredients").delete().eq("plan_id", plan.id);

  const selections = [
    lunch && { slot: "lunch", recipe: lunch, servings: family.lunch_servings },
    dinner && { slot: "dinner", recipe: dinner, servings: family.dinner_servings },
  ].filter(Boolean) as {
    slot: "lunch" | "dinner";
    recipe: Recipe & { recipe_ingredients: Ingredient[] };
    servings: number;
  }[];

  if (selections.length) {
    await supabase.from("meal_prep_plan_recipes").insert(
      selections.map((selection) => ({
        plan_id: plan.id,
        recipe_id: selection.recipe.id,
        slot: selection.slot,
        servings: selection.servings,
      })),
    );
  }

  const groceryRows = selections.flatMap((selection) => {
    const scale = selection.servings / selection.recipe.servings;
    return selection.recipe.recipe_ingredients.map((ingredient) => ({
      plan_id: plan.id,
      slot: selection.slot,
      recipe_id: selection.recipe.id,
      name: ingredient.name,
      unit: ingredient.unit,
      quantity: ingredient.quantity === null ? null : Number((ingredient.quantity * scale).toFixed(2)),
      source_lines: [
        {
          recipe: selection.recipe.title,
          originalQuantity: ingredient.quantity,
          scale,
        },
      ],
    }));
  });
  if (groceryRows.length) {
    await supabase.from("meal_prep_plan_ingredients").insert(groceryRows);
  }

  revalidatePath(`/families/${familyId}/meal-prep`);
}
