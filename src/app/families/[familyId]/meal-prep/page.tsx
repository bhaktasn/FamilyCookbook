import Link from "next/link";
import { CalendarDays, RefreshCw } from "lucide-react";
import { generateMealPrepPlan } from "@/lib/actions";
import { createClient } from "@/lib/supabase/server";
import { formatQuantity, mondayFor } from "@/lib/utils";

type MealPrepRecipeRow = {
  id: string;
  slot: string;
  servings: number;
  recipes: { title: string; description: string | null } | null;
};

type MealPrepIngredientRow = {
  id: string;
  name: string;
  quantity: number | null;
  unit: string | null;
};

export default async function MealPrepPage({
  params,
}: {
  params: Promise<{ familyId: string }>;
}) {
  const { familyId } = await params;
  const supabase = await createClient();
  const weekStart = mondayFor();
  const action = generateMealPrepPlan.bind(null, familyId);

  const { data: family } = await supabase.from("families").select("*").eq("id", familyId).single();
  const { data: plan } = await supabase
    .from("meal_prep_plans")
    .select("*, meal_prep_plan_recipes(*, recipes(title, description)), meal_prep_plan_ingredients(*)")
    .eq("family_id", familyId)
    .eq("week_start", weekStart)
    .maybeSingle();

  const selected = (plan?.meal_prep_plan_recipes || []) as MealPrepRecipeRow[];
  const groceries = (plan?.meal_prep_plan_ingredients || []) as MealPrepIngredientRow[];

  return (
    <div>
      <Link className="text-sm font-bold text-[#a9472b]" href={`/families/${familyId}`}>
        Back to {family?.name}
      </Link>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Week of {weekStart}</p>
          <h1 className="mt-1 text-4xl font-black">Meal prep</h1>
        </div>
        <form action={action}>
          <button className="btn btn-primary">
            <RefreshCw size={17} />
            Generate this week
          </button>
        </form>
      </div>

      <section className="mt-6 grid gap-4 md:grid-cols-2">
        {["lunch", "dinner"].map((slot) => {
          const row = selected.find((item) => item.slot === slot);
          return (
            <div className="panel panel-hover p-5" key={slot}>
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-black capitalize">{slot}</h2>
                <span className="icon-badge !h-9 !w-9">
                  <CalendarDays size={18} />
                </span>
              </div>
              {row ? (
                <>
                  <h3 className="mt-6 text-xl font-black">{row.recipes?.title}</h3>
                  <p className="mt-2 text-sm text-[#6e4329]">{row.recipes?.description}</p>
                  <span className="chip mt-4">Scaled to {row.servings} servings</span>
                </>
              ) : (
                <p className="mt-6 text-[#6e4329]">
                  No eligible {slot} recipe has been assigned yet.
                </p>
              )}
            </div>
          );
        })}
      </section>

      <section className="panel mt-6 p-6">
        <h2 className="text-2xl font-black">Ingredients for the week</h2>
        {groceries.length ? (
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {groceries.map((ingredient) => (
              <div className="flex justify-between gap-3 border-b border-[#6e4329]/10 pb-2" key={ingredient.id}>
                <span>{ingredient.name}</span>
                <span className="font-black text-[#a9472b]">
                  {[formatQuantity(ingredient.quantity), ingredient.unit].filter(Boolean).join(" ")}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-[#6e4329]">
            Generate a plan after adding recipes marked for meal-prepped lunch or dinner.
          </p>
        )}
      </section>
    </div>
  );
}
