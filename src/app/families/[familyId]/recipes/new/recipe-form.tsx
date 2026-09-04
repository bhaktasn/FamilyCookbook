"use client";

import Link from "next/link";
import { useId, useState, useTransition } from "react";
import { createRecipe, updateRecipe } from "@/lib/actions";
import type { Family, Ingredient, Recipe, Step } from "@/lib/types";

type IngredientRow = {
  key: string;
  quantity: string;
  unit: string;
  name: string;
};

type StepRow = {
  key: string;
  instruction: string;
  image: File | null;
};

const COMMON_UNITS = [
  "g",
  "kg",
  "ml",
  "l",
  "tsp",
  "tbsp",
  "cup",
  "oz",
  "lb",
  "clove",
  "can",
  "pinch",
  "slice",
];

let rowCounter = 0;
function nextKey() {
  rowCounter += 1;
  return `row-${rowCounter}`;
}

function emptyIngredient(): IngredientRow {
  return { key: nextKey(), quantity: "", unit: "", name: "" };
}

function emptyStep(): StepRow {
  return { key: nextKey(), instruction: "", image: null };
}

// Mirrors the leading quantity/unit heuristic the app used for textarea parsing,
// but here it only seeds editable fields the user can correct.
function parseIngredientLine(line: string): Omit<IngredientRow, "key"> {
  const match = line.match(/^(\d+(?:\.\d+)?|\d+\/\d+)?\s*([a-zA-Z]+)?\s*(.*)$/);
  const quantity = match?.[1] ?? "";
  const unit = match?.[2] ?? "";
  const name = match?.[3]?.trim() || line.trim();
  // Only treat a leading word as a unit if there's still a name left over.
  if (unit && name) return { quantity, unit, name };
  return { quantity, unit: "", name: line.trim() };
}

function quantityToNumber(raw: string): number | null {
  const value = raw.trim();
  if (!value) return null;
  if (value.includes("/")) {
    const [left, right] = value.split("/").map(Number);
    return right ? left / right : null;
  }
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

export default function RecipeForm({
  familyId,
  families,
  recipe,
  initialIngredients = [],
  initialSteps = [],
  sharedFamilyIds = [],
}: {
  familyId: string;
  families: Family[];
  recipe?: Recipe;
  initialIngredients?: Ingredient[];
  initialSteps?: Step[];
  sharedFamilyIds?: string[];
}) {
  const unitsListId = useId();
  const [ingredients, setIngredients] = useState<IngredientRow[]>(
    initialIngredients.length
      ? initialIngredients.map((ingredient) => ({
          key: ingredient.id,
          quantity: ingredient.quantity?.toString() ?? "",
          unit: ingredient.unit ?? "",
          name: ingredient.name,
        }))
      : [emptyIngredient()],
  );
  const [steps, setSteps] = useState<StepRow[]>(
    initialSteps.length
      ? initialSteps.map((step) => ({
          key: step.id,
          instruction: step.instruction,
          image: null,
        }))
      : [emptyStep()],
  );
  const [cover, setCover] = useState<File | null>(null);
  const [ingredientPaste, setIngredientPaste] = useState("");
  const [stepPaste, setStepPaste] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const shareTargets = families.filter((family) => family.id !== familyId);
  const isEditing = Boolean(recipe);

  function updateIngredient(key: string, patch: Partial<IngredientRow>) {
    setIngredients((rows) => rows.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  }

  function updateStep(key: string, patch: Partial<StepRow>) {
    setSteps((rows) => rows.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  }

  function applyIngredientPaste() {
    const parsed = ingredientPaste
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => ({ key: nextKey(), ...parseIngredientLine(line) }));
    if (!parsed.length) return;
    setIngredients((rows) => {
      const existing = rows.filter((row) => row.name.trim() || row.quantity.trim());
      return [...existing, ...parsed];
    });
    setIngredientPaste("");
  }

  function applyStepPaste() {
    const parsed = stepPaste
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((instruction) => ({ key: nextKey(), instruction, image: null as File | null }));
    if (!parsed.length) return;
    setSteps((rows) => {
      const existing = rows.filter((row) => row.instruction.trim());
      return [...existing, ...parsed];
    });
    setStepPaste("");
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const form = event.currentTarget;
    const data = new FormData(form);

    const cleanIngredients = ingredients
      .filter((row) => row.name.trim())
      .map((row) => ({
        name: row.name.trim(),
        quantity: quantityToNumber(row.quantity),
        unit: row.unit.trim() || null,
      }));
    if (!cleanIngredients.length) {
      setError("Add at least one ingredient.");
      return;
    }

    const cleanSteps = steps.filter((row) => row.instruction.trim());
    if (!cleanSteps.length) {
      setError("Add at least one step.");
      return;
    }

    data.set("ingredients_json", JSON.stringify(cleanIngredients));
    data.set("steps_json", JSON.stringify(cleanSteps.map((row) => row.instruction.trim())));
    data.set(
      "existing_step_images",
      JSON.stringify(
        cleanSteps.map((row) => {
          const index = steps.findIndex((step) => step.key === row.key);
          return index >= 0 ? initialSteps[index]?.image_path ?? null : null;
        }),
      ),
    );
    cleanSteps.forEach((row, index) => {
      if (row.image) data.set(`step_image_${index}`, row.image);
    });
    if (cover) data.set("cover", cover);

    startTransition(async () => {
      try {
        if (recipe) {
          await updateRecipe(recipe.id, data);
        } else {
          await createRecipe(familyId, data);
        }
      } catch (submitError) {
        setError(submitError instanceof Error ? submitError.message : "Something went wrong.");
      }
    });
  }

  return (
    <div className="mx-auto max-w-4xl">
      <Link className="text-sm font-bold text-[#a9472b]" href={`/families/${familyId}`}>
        Back to family
      </Link>
      <p className="eyebrow mt-3">{isEditing ? "Update the details" : "From your kitchen"}</p>
      <h1 className="mt-1 text-4xl font-black">{isEditing ? "Edit recipe" : "Add a recipe"}</h1>

      <form onSubmit={handleSubmit} className="panel mt-6 grid gap-5 p-6">
        <div className="grid gap-4 md:grid-cols-2">
          <label className="grid gap-1 text-sm font-bold">
            Recipe title
            <input className="field" name="title" defaultValue={recipe?.title} required />
          </label>
          <label className="grid gap-1 text-sm font-bold">
            Servings
            <input className="field" min="1" name="servings" type="number" defaultValue={recipe?.servings ?? 4} />
          </label>
          <label className="grid gap-1 text-sm font-bold">
            Prep minutes
            <input className="field" min="0" name="prep_minutes" type="number" defaultValue={recipe?.prep_minutes ?? ""} />
          </label>
          <label className="grid gap-1 text-sm font-bold">
            Cook minutes
            <input className="field" min="0" name="cook_minutes" type="number" defaultValue={recipe?.cook_minutes ?? ""} />
          </label>
        </div>

        <label className="grid gap-1 text-sm font-bold">
          Description
          <textarea className="field min-h-24" name="description" defaultValue={recipe?.description ?? ""} />
        </label>

        <label className="grid gap-1 text-sm font-bold">
          Cover image
          <input
            className="field"
            type="file"
            accept="image/*"
            onChange={(event) => setCover(event.target.files?.[0] ?? null)}
          />
        </label>

        <div className="grid gap-3 rounded-xl border border-[var(--crust-soft)] bg-[#f0dab7] p-4">
          <p className="font-serif text-lg font-black">Meal prep</p>
          <label className="flex items-center gap-2 font-bold">
            <input name="meal_prep_lunch" type="checkbox" defaultChecked={recipe?.meal_prep_lunch} />
            Good for meal-prepped lunches
          </label>
          <label className="flex items-center gap-2 font-bold">
            <input name="meal_prep_dinner" type="checkbox" defaultChecked={recipe?.meal_prep_dinner} />
            Good for meal-prepped dinners
          </label>
        </div>

        {/* Ingredients */}
        <section className="grid gap-3">
          <div className="flex items-center justify-between">
            <p className="font-serif text-xl font-black">Ingredients</p>
            <button
              type="button"
              className="btn btn-secondary text-xs"
              onClick={() => setIngredients((rows) => [...rows, emptyIngredient()])}
            >
              + Add ingredient
            </button>
          </div>

          <datalist id={unitsListId}>
            {COMMON_UNITS.map((unit) => (
              <option key={unit} value={unit} />
            ))}
          </datalist>

          <div className="grid gap-2">
            {ingredients.map((row, index) => (
              <div key={row.key} className="grid grid-cols-[3.5rem_5rem_1fr_auto] items-center gap-2">
                <input
                  className="field text-center"
                  aria-label="Quantity"
                  placeholder="1"
                  inputMode="decimal"
                  value={row.quantity}
                  onChange={(event) => updateIngredient(row.key, { quantity: event.target.value })}
                />
                <input
                  className="field"
                  aria-label="Unit"
                  placeholder="cup"
                  list={unitsListId}
                  value={row.unit}
                  onChange={(event) => updateIngredient(row.key, { unit: event.target.value })}
                />
                <input
                  className="field"
                  aria-label="Ingredient"
                  placeholder="rice"
                  value={row.name}
                  onChange={(event) => updateIngredient(row.key, { name: event.target.value })}
                />
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    className="btn btn-secondary px-2 py-1 text-xs"
                    aria-label="Move up"
                    disabled={index === 0}
                    onClick={() => setIngredients((rows) => move(rows, index, index - 1))}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary px-2 py-1 text-xs"
                    aria-label="Move down"
                    disabled={index === ingredients.length - 1}
                    onClick={() => setIngredients((rows) => move(rows, index, index + 1))}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary px-2 py-1 text-xs"
                    aria-label="Remove ingredient"
                    onClick={() =>
                      setIngredients((rows) =>
                        rows.length > 1 ? rows.filter((r) => r.key !== row.key) : rows,
                      )
                    }
                  >
                    ✕
                  </button>
                </div>
              </div>
            ))}
          </div>

          <details className="text-sm">
            <summary className="cursor-pointer font-bold text-[#6e4329]">
              Paste a list to bulk-add
            </summary>
            <div className="mt-2 grid gap-2">
              <textarea
                className="field min-h-24"
                placeholder={"1 cup rice\n2 tbsp olive oil\n4 chicken thighs"}
                value={ingredientPaste}
                onChange={(event) => setIngredientPaste(event.target.value)}
              />
              <button
                type="button"
                className="btn btn-secondary justify-self-start text-xs"
                onClick={applyIngredientPaste}
              >
                Parse into rows
              </button>
            </div>
          </details>
        </section>

        {/* Steps */}
        <section className="grid gap-3">
          <div className="flex items-center justify-between">
            <p className="font-serif text-xl font-black">Steps</p>
            <button
              type="button"
              className="btn btn-secondary text-xs"
              onClick={() => setSteps((rows) => [...rows, emptyStep()])}
            >
              + Add step
            </button>
          </div>

          <div className="grid gap-3">
            {steps.map((row, index) => (
              <div key={row.key} className="rounded-lg border border-[#6e4329]/20 p-3">
                <div className="flex items-start gap-2">
                  <span className="mt-2 w-6 shrink-0 text-center font-black text-[#a9472b]">
                    {index + 1}
                  </span>
                  <textarea
                    className="field min-h-16 flex-1"
                    aria-label={`Step ${index + 1}`}
                    placeholder="Describe this step…"
                    value={row.instruction}
                    onChange={(event) => updateStep(row.key, { instruction: event.target.value })}
                  />
                  <div className="flex flex-col gap-1">
                    <button
                      type="button"
                      className="btn btn-secondary px-2 py-1 text-xs"
                      aria-label="Move up"
                      disabled={index === 0}
                      onClick={() => setSteps((rows) => move(rows, index, index - 1))}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary px-2 py-1 text-xs"
                      aria-label="Move down"
                      disabled={index === steps.length - 1}
                      onClick={() => setSteps((rows) => move(rows, index, index + 1))}
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary px-2 py-1 text-xs"
                      aria-label="Remove step"
                      onClick={() =>
                        setSteps((rows) =>
                          rows.length > 1 ? rows.filter((r) => r.key !== row.key) : rows,
                        )
                      }
                    >
                      ✕
                    </button>
                  </div>
                </div>
                <label className="mt-2 ml-8 flex flex-wrap items-center gap-2 text-xs font-bold">
                  Step image
                  <input
                    type="file"
                    accept="image/*"
                    className="field text-xs"
                    onChange={(event) => updateStep(row.key, { image: event.target.files?.[0] ?? null })}
                  />
                  {row.image ? <span className="text-[#6f7d4f]">{row.image.name}</span> : null}
                </label>
              </div>
            ))}
          </div>

          <details className="text-sm">
            <summary className="cursor-pointer font-bold text-[#6e4329]">
              Paste steps to bulk-add
            </summary>
            <div className="mt-2 grid gap-2">
              <textarea
                className="field min-h-24"
                placeholder={"Season everything well.\nRoast until browned.\nRest, slice, and serve."}
                value={stepPaste}
                onChange={(event) => setStepPaste(event.target.value)}
              />
              <button
                type="button"
                className="btn btn-secondary justify-self-start text-xs"
                onClick={applyStepPaste}
              >
                Parse into steps
              </button>
            </div>
          </details>
        </section>

        {shareTargets.length ? (
          <fieldset className="grid gap-2 rounded-lg border border-[#6e4329]/20 p-4">
            <legend className="px-2 text-sm font-black">Also share with</legend>
            {shareTargets.map((family) => (
              <label className="flex items-center gap-2 text-sm font-bold" key={family.id}>
                <input
                  name="share_family_ids"
                  value={family.id}
                  type="checkbox"
                  defaultChecked={sharedFamilyIds.includes(family.id)}
                />
                {family.name}
              </label>
            ))}
          </fieldset>
        ) : null}

        {error ? <p className="text-sm font-bold text-[#a9472b]">{error}</p> : null}

        <button className="btn btn-primary" disabled={pending}>
          {pending ? "Saving…" : isEditing ? "Save changes" : "Save recipe"}
        </button>
      </form>
    </div>
  );
}
