import Link from "next/link";
import { MailPlus, Pencil, Plus, Utensils, Users } from "lucide-react";
import { createFamily } from "@/lib/actions";
import { createClient } from "@/lib/supabase/server";
import type { Family } from "@/lib/types";

export default async function FamiliesPage() {
  const supabase = await createClient();
  const { data: families } = await supabase
    .from("families")
    .select("*")
    .order("created_at", { ascending: true });

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
      <section>
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Your tables</p>
            <h1 className="mt-2 text-4xl font-black">Families</h1>
          </div>
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {(families as Family[] | null)?.map((family) => (
            <div key={family.id} className="panel panel-hover p-5">
              <div className="flex items-center justify-between">
                <span className="icon-badge">
                  <Users size={20} />
                </span>
                <div className="flex items-center gap-2">
                  <span className="chip">
                    {family.parent_family_id ? "Sub-family" : "Family"}
                  </span>
                  <Link
                    className="btn btn-secondary px-2 py-2"
                    href={`/families/${family.id}/settings`}
                    aria-label={`Edit ${family.name}`}
                    title="Edit family"
                  >
                    <Pencil size={14} />
                  </Link>
                </div>
              </div>
              <h2 className="mt-6 text-2xl font-black">{family.name}</h2>
              <p className="mt-2 line-clamp-2 text-sm text-[#6e4329]">
                {family.description || "Recipes, meal prep, and shared family notes."}
              </p>
              <div className="mt-5 grid grid-cols-2 gap-2 text-sm">
                <Link className="btn btn-primary col-span-2" href={`/families/${family.id}`}>
                  Open family
                </Link>
                <Link className="btn btn-secondary" href={`/families/${family.id}/recipes/new`}>
                  <Utensils size={15} />
                  Add recipe
                </Link>
                <Link className="btn btn-secondary" href={`/families/${family.id}#invite`}>
                  <MailPlus size={15} />
                  Invite
                </Link>
              </div>
            </div>
          ))}
          {!families?.length ? (
            <div className="panel p-8 text-center md:col-span-2">
              <h2 className="text-2xl font-black">Start your first family cookbook</h2>
              <p className="mt-2 text-[#6e4329]">
                Create a family, invite members, then start adding the recipes everyone asks for.
              </p>
            </div>
          ) : null}
        </div>
      </section>

      <aside className="panel h-fit p-5 lg:sticky lg:top-24">
        <h2 className="flex items-center gap-2 text-2xl font-black">
          <span className="icon-badge !h-9 !w-9">
            <Plus size={18} />
          </span>
          New family
        </h2>
        <form action={createFamily} className="mt-5 grid gap-3">
          <label className="grid gap-1 text-sm font-bold">
            Name
            <input className="field" name="name" placeholder="The Garcia Kitchen" required />
          </label>
          <label className="grid gap-1 text-sm font-bold">
            Description
            <textarea className="field min-h-24" name="description" />
          </label>
          <label className="grid gap-1 text-sm font-bold">
            Parent family
            <select className="field" name="parent_family_id">
              <option value="">None</option>
              {(families as Family[] | null)?.map((family) => (
                <option key={family.id} value={family.id}>
                  {family.name}
                </option>
              ))}
            </select>
            <span className="text-xs font-normal text-[#6e4329]">
              Pick one of your existing families to create a sub-family under it.
            </span>
          </label>
          <button className="btn btn-primary">Create family</button>
        </form>
      </aside>
    </div>
  );
}
