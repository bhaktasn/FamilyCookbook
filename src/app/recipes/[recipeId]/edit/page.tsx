import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Family, Ingredient, Recipe, Step } from "@/lib/types";
import RecipeForm from "@/app/families/[familyId]/recipes/new/recipe-form";

type ShareRow = {
  family_id: string;
};

export default async function EditRecipePage({
  params,
}: {
  params: Promise<{ recipeId: string }>;
}) {
  const { recipeId } = await params;
  const supabase = await createClient();
  const [{ data: recipe }, { data: ingredients }, { data: steps }, { data: shares }, { data: families }] =
    await Promise.all([
      supabase.from("recipes").select("*").eq("id", recipeId).single(),
      supabase.from("recipe_ingredients").select("*").eq("recipe_id", recipeId).order("sort_order"),
      supabase.from("recipe_steps").select("*").eq("recipe_id", recipeId).order("sort_order"),
      supabase.from("recipe_family_shares").select("family_id").eq("recipe_id", recipeId),
      supabase.from("families").select("*").order("name"),
    ]);

  if (!recipe) notFound();

  return (
    <RecipeForm
      familyId={(recipe as Recipe).family_id}
      families={(families as Family[] | null) ?? []}
      recipe={recipe as Recipe}
      initialIngredients={(ingredients as Ingredient[] | null) ?? []}
      initialSteps={(steps as Step[] | null) ?? []}
      sharedFamilyIds={((shares as ShareRow[] | null) ?? []).map((share) => share.family_id)}
    />
  );
}
