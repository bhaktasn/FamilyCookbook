import Link from "next/link";
import { CalendarDays, Images, type LucideIcon, Users, Wheat } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: families } = user
    ? await supabase.from("families").select("id,name,description,parent_family_id").order("name")
    : { data: null };

  return (
    <div className="grid gap-8">
      <section className="wood wood-edge seam-top grid min-h-[460px] content-end rounded-2xl p-8 text-[#fff8e8] md:p-12">
        <span className="mb-4 inline-flex w-fit items-center gap-2 rounded-full bg-[#fff8e8]/12 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.22em] text-[#ffe6bc] ring-1 ring-[#fff8e8]/20">
          <Wheat size={15} />
          Family recipes · weeknight plans · shared memory
        </span>
        <h1 className="max-w-3xl text-5xl font-black leading-[1.05] md:text-6xl">
          A cookbook that feels like it belongs on the kitchen table.
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-[#fff0d1]">
          Invite relatives, organize parent and sub-families, save recipe photos and
          steps, then turn trusted favorites into weekly meal prep.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          {user ? (
            <Link className="btn bg-[#fff8e8] text-[#6e4329]" href="/families">
              <Users size={17} />
              View your families
            </Link>
          ) : (
            <>
              <Link className="btn bg-[#fff8e8] text-[#6e4329]" href="/login">
                Sign in
              </Link>
              <Link className="btn bg-[#fff8e8]/20" href="/login">
                Create account
              </Link>
            </>
          )}
        </div>
      </section>

      {user ? (
        <section>
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Signed in</p>
              <h2 className="mt-2 text-3xl font-black">Your family cookbooks</h2>
            </div>
            <Link className="btn btn-secondary" href="/families">
              Manage all
            </Link>
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {families?.map((family) => (
              <Link className="panel panel-hover p-5" href={`/families/${family.id}`} key={family.id}>
                <span className="chip">{family.parent_family_id ? "Sub-family" : "Family"}</span>
                <h3 className="mt-4 text-2xl font-black">{family.name}</h3>
                <p className="mt-2 line-clamp-2 text-sm text-[#6e4329]">
                  {family.description || "Recipes and meal prep for this table."}
                </p>
              </Link>
            ))}
            {!families?.length ? (
              <div className="panel p-6 md:col-span-3">
                <h3 className="text-xl font-black">No families yet</h3>
                <p className="mt-2 text-[#6e4329]">
                  Create your first family cookbook or accept an invite from a relative.
                </p>
                <Link className="btn btn-primary mt-4" href="/families">
                  Create a family
                </Link>
              </div>
            ) : null}
          </div>
        </section>
      ) : (
        <section className="grid gap-4 md:grid-cols-3">
          {(
            [
              ["Families", "Parent and sub-family spaces with explicit recipe sharing.", Users],
              ["Recipe pages", "Ingredients, quantities, steps, and image uploads.", Images],
              ["Meal prep", "Weekly lunch and dinner picks with scaled grocery lists.", CalendarDays],
            ] as [string, string, LucideIcon][]
          ).map(([title, copy, Icon]) => (
            <div className="panel panel-hover p-6" key={String(title)}>
              <span className="icon-badge">
                <Icon size={22} />
              </span>
              <h2 className="mt-5 text-xl font-black">{title}</h2>
              <p className="mt-2 text-sm text-[#6e4329]">{copy}</p>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
