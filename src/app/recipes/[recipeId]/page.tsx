import Image from "next/image";
import Link from "next/link";
import { Clock, Pencil, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatQuantity, getSignedImageUrl } from "@/lib/utils";
import type { Ingredient, Recipe, Step } from "@/lib/types";

type ShareRow = {
  families: { name: string } | null;
};

export default async function RecipePage({
  params,
}: {
  params: Promise<{ recipeId: string }>;
}) {
  const { recipeId } = await params;
  const supabase = await createClient();
  const { data: recipe } = await supabase
    .from("recipes")
    .select("*, profiles(full_name,email), families(name)")
    .eq("id", recipeId)
    .single();
  const [{ data: ingredients }, { data: steps }, { data: shares }] = await Promise.all([
    supabase.from("recipe_ingredients").select("*").eq("recipe_id", recipeId).order("sort_order"),
    supabase.from("recipe_steps").select("*").eq("recipe_id", recipeId).order("sort_order"),
    supabase.from("recipe_family_shares").select("families(name)").eq("recipe_id", recipeId),
  ]);

  if (!recipe) {
    return <div className="panel p-8">Recipe not found.</div>;
  }

  const coverUrl = await getSignedImageUrl((recipe as Recipe).cover_image_path);
  const stepImageUrls = await Promise.all(
    ((steps as Step[] | null) || []).map((step) => getSignedImageUrl(step.image_path)),
  );

  return (
    <article className="grid gap-8 lg:grid-cols-[1fr_320px]">
      <section>
        {coverUrl ? (
          <div className="relative h-[360px] overflow-hidden rounded-2xl border border-[var(--crust)] shadow-[0_18px_44px_rgba(74,43,24,0.18)]">
            <Image src={coverUrl} alt="" fill className="object-cover" />
          </div>
        ) : (
          <div className="wood wood-edge flex h-[280px] items-end rounded-2xl p-8 text-[#fff8e8]">
            <p className="text-2xl font-black">No photo yet</p>
          </div>
        )}
        <div className="mt-6">
          <p className="eyebrow">{(recipe as Recipe).families?.name}</p>
          <h1 className="mt-2 text-5xl font-black leading-[1.05]">{(recipe as Recipe).title}</h1>
          <p className="mt-3 text-lg text-[#6e4329]">{(recipe as Recipe).description}</p>
          <div className="mt-5 flex flex-wrap gap-2.5 text-sm font-bold">
            <span className="chip">
              <Users size={15} />
              Serves {(recipe as Recipe).servings}
            </span>
            <span className="chip">
              <Clock size={15} />
              {((recipe as Recipe).prep_minutes || 0) + ((recipe as Recipe).cook_minutes || 0)} min
            </span>
          </div>
        </div>

        <section className="mt-8 panel p-6">
          <h2 className="text-2xl font-black">Ingredients</h2>
          <ul className="mt-4 grid gap-3">
            {(ingredients as Ingredient[] | null)?.map((ingredient) => (
              <li className="flex gap-3 border-b border-[#6e4329]/10 pb-2" key={ingredient.id}>
                <span className="w-24 font-black text-[#a9472b]">
                  {[formatQuantity(ingredient.quantity), ingredient.unit].filter(Boolean).join(" ")}
                </span>
                <span>{ingredient.name}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-8 panel p-6">
          <h2 className="text-2xl font-black">Steps</h2>
          <ol className="mt-4 grid gap-5">
            {(steps as Step[] | null)?.map((step, index) => (
              <li className="grid gap-3 md:grid-cols-[2.5rem_1fr]" key={step.id}>
                <span className="step-badge">{index + 1}</span>
                <div>
                  <p className="leading-relaxed">{step.instruction}</p>
                  {stepImageUrls[index] ? (
                    <div className="relative mt-3 h-56 overflow-hidden rounded-lg">
                      <Image src={stepImageUrls[index]} alt="" fill className="object-cover" />
                    </div>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
        </section>
      </section>

      <aside className="grid h-fit gap-4 lg:sticky lg:top-24">
        <section className="panel p-5">
          <h2 className="text-xl font-black">From the kitchen of</h2>
          <p className="mt-2 text-[#6e4329]">
            {(recipe as Recipe).profiles?.full_name ||
              (recipe as Recipe).profiles?.email ||
              "A family member"}
          </p>
        </section>
        <section className="panel p-5">
          <h2 className="text-xl font-black">Shared with</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="chip">{(recipe as Recipe).families?.name}</span>
            {(shares as ShareRow[] | null)?.map((share, index) => (
              <span className="chip" key={index}>
                {share.families?.name}
              </span>
            ))}
          </div>
        </section>
        <Link className="btn btn-primary" href={`/families/${(recipe as Recipe).family_id}`}>
          Back to family
        </Link>
        <Link className="btn btn-secondary" href={`/recipes/${(recipe as Recipe).id}/edit`}>
          <Pencil size={16} />
          Edit recipe
        </Link>
      </aside>
    </article>
  );
}
