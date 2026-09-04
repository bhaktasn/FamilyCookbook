import Image from "next/image";
import Link from "next/link";
import { CalendarDays, MailPlus, Pencil, Plus, Settings, Soup, Users } from "lucide-react";
import { createFamily, createInvite } from "@/lib/actions";
import { createClient } from "@/lib/supabase/server";
import { getSignedImageUrl } from "@/lib/utils";
import type { Family, Recipe } from "@/lib/types";

type MemberRow = {
  role: string;
  profiles: { full_name: string | null; email: string | null } | null;
};

type InviteRow = {
  id: string;
  email: string;
  token: string;
};

export default async function FamilyPage({
  params,
}: {
  params: Promise<{ familyId: string }>;
}) {
  const { familyId } = await params;
  const supabase = await createClient();
  const [{ data: family }, { data: recipes }, { data: members }, { data: invites }] =
    await Promise.all([
      supabase.from("families").select("*").eq("id", familyId).single(),
      supabase
        .from("recipes")
        .select("*, profiles(full_name,email), families(name)")
        .order("created_at", { ascending: false }),
      supabase.from("family_members").select("role, profiles(full_name,email)").eq("family_id", familyId),
      supabase.from("family_invites").select("*").eq("family_id", familyId).is("accepted_at", null),
    ]);

  const inviteAction = createInvite.bind(null, familyId);

  const recipeList = (recipes as Recipe[] | null) ?? [];
  const recipeCovers = await Promise.all(
    recipeList.map((recipe) => getSignedImageUrl(recipe.cover_image_path)),
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
      <section>
        <div className="wood wood-edge seam-top rounded-2xl p-7 text-[#fff8e8] md:p-9">
          <p className="text-sm font-bold uppercase tracking-[0.22em] text-[#ffe6bc]">
            Family table
          </p>
          <h1 className="mt-2 text-4xl font-black md:text-5xl">{(family as Family | null)?.name}</h1>
          <p className="mt-3 max-w-2xl text-[#fff0d1]">
            {(family as Family | null)?.description ||
              "A shared place for recipes, grocery memory, and weekly prep."}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link className="btn bg-[#fff8e8] text-[#6e4329]" href={`/families/${familyId}/recipes/new`}>
              <Plus size={17} />
              Add recipe
            </Link>
            <a className="btn bg-[#fff8e8]/20" href="#invite">
              <MailPlus size={17} />
              Invite family
            </a>
            <Link className="btn bg-[#fff8e8]/20" href={`/families/${familyId}/meal-prep`}>
              <CalendarDays size={17} />
              Meal prep
            </Link>
            <Link className="btn bg-[#fff8e8]/20" href={`/families/${familyId}/settings`}>
              <Settings size={17} />
              Settings
            </Link>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">Saved here and shared here</p>
            <h2 className="mt-1 text-3xl font-black">Recipe box</h2>
          </div>
          <Link className="btn btn-primary" href={`/families/${familyId}/recipes/new`}>
            <Plus size={16} />
            Add recipe
          </Link>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {recipeList.map((recipe, index) => (
            <div className="panel panel-hover overflow-hidden" key={recipe.id}>
              <Link href={`/recipes/${recipe.id}`} className="block">
                <div className="relative h-40 w-full overflow-hidden border-b border-[var(--crust)]">
                  {recipeCovers[index] ? (
                    <Image src={recipeCovers[index]} alt="" fill className="object-cover" />
                  ) : (
                    <div className="wood flex h-full items-center justify-center text-[#fff8e8]/85">
                      <Soup size={34} />
                    </div>
                  )}
                </div>
              </Link>
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <Link className="min-w-0 flex-1" href={`/recipes/${recipe.id}`}>
                    <p className="eyebrow text-[0.68rem]">{recipe.families?.name}</p>
                    <h3 className="mt-2 text-2xl font-black">{recipe.title}</h3>
                  </Link>
                  <Link
                    className="btn btn-secondary px-2 py-2"
                    href={`/recipes/${recipe.id}/edit`}
                    aria-label={`Edit ${recipe.title}`}
                    title="Edit recipe"
                  >
                    <Pencil size={14} />
                  </Link>
                </div>
                <Link href={`/recipes/${recipe.id}`}>
                  <p className="mt-2 line-clamp-2 text-sm text-[#6e4329]">{recipe.description}</p>
                  <p className="mt-5 text-sm font-bold">
                    From {recipe.profiles?.full_name || recipe.profiles?.email || "a family member"}
                  </p>
                </Link>
              </div>
            </div>
          ))}
          {!recipes?.length ? (
            <div className="panel p-6 md:col-span-2">
              <h3 className="text-xl font-black">No recipes yet</h3>
              <p className="mt-2 text-[#6e4329]">Add a recipe to start the family collection.</p>
              <Link className="btn btn-primary mt-4" href={`/families/${familyId}/recipes/new`}>
                Add the first recipe
              </Link>
            </div>
          ) : null}
        </div>
      </section>

      <aside className="grid h-fit gap-4 lg:sticky lg:top-24">
        <section className="panel p-5">
          <h2 className="flex items-center gap-2 text-xl font-black">
            <span className="icon-badge !h-9 !w-9">
              <Users size={18} />
            </span>
            New sub-family
          </h2>
          <p className="mt-2 text-sm text-[#6e4329]">
            Create a smaller table under this family for a household, branch, or meal-prep group.
          </p>
          <form action={createFamily} className="mt-4 grid gap-3">
            <input type="hidden" name="parent_family_id" value={familyId} />
            <input className="field" name="name" placeholder="Garcia cousins" required />
            <textarea className="field min-h-20" name="description" placeholder="Optional note" />
            <button className="btn btn-secondary">Create sub-family</button>
          </form>
        </section>

        <section className="panel p-5">
          <h2 className="text-xl font-black">Members</h2>
          <div className="mt-4 grid gap-3 text-sm">
            {(members as MemberRow[] | null)?.map((member, index) => (
              <div className="flex justify-between gap-3 border-b border-[#6e4329]/10 pb-2" key={index}>
                <span>{member.profiles?.full_name || member.profiles?.email}</span>
                <span className="font-black capitalize text-[#a9472b]">{member.role}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="panel p-5" id="invite">
          <h2 className="flex items-center gap-2 text-xl font-black">
            <span className="icon-badge !h-9 !w-9">
              <MailPlus size={18} />
            </span>
            Invite family members
          </h2>
          <p className="mt-2 text-sm text-[#6e4329]">
            Create an invite link, then send it to the family member you want to add.
          </p>
          <form action={inviteAction} className="mt-4 grid gap-3">
            <input className="field" name="email" type="email" placeholder="relative@example.com" required />
            <select className="field" name="role">
              <option value="member">Member</option>
              <option value="admin">Admin</option>
            </select>
            <button className="btn btn-primary">Create invite</button>
          </form>
          {invites?.length ? (
            <div className="mt-4 grid gap-2 text-xs">
              {(invites as InviteRow[]).map((invite) => (
                <div className="rounded-md bg-[#f3dec0] p-2" key={invite.id}>
                  <p className="font-bold">{invite.email}</p>
                  <p className="break-all">/invite/{invite.token}</p>
                </div>
              ))}
            </div>
          ) : null}
        </section>
      </aside>
    </div>
  );
}
