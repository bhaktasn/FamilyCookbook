import Link from "next/link";
import { updateFamilySettings } from "@/lib/actions";
import { createClient } from "@/lib/supabase/server";
import type { Family } from "@/lib/types";

export default async function FamilySettingsPage({
  params,
}: {
  params: Promise<{ familyId: string }>;
}) {
  const { familyId } = await params;
  const supabase = await createClient();
  const { data: family } = await supabase.from("families").select("*").eq("id", familyId).single();
  const row = family as Family | null;
  const action = updateFamilySettings.bind(null, familyId);

  return (
    <div className="mx-auto max-w-3xl">
      <Link className="text-sm font-bold text-[#a9472b]" href={`/families/${familyId}`}>
        Back to family
      </Link>
      <p className="eyebrow mt-3">Manage this table</p>
      <h1 className="mt-1 text-4xl font-black">Family settings</h1>
      <form action={action} className="panel mt-6 grid gap-4 p-6">
        <label className="grid gap-1 text-sm font-bold">
          Name
          <input className="field" name="name" defaultValue={row?.name} required />
        </label>
        <label className="grid gap-1 text-sm font-bold">
          Description
          <textarea className="field min-h-24" name="description" defaultValue={row?.description || ""} />
        </label>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="grid gap-1 text-sm font-bold">
            Lunch servings
            <input className="field" name="lunch_servings" type="number" min="1" defaultValue={row?.lunch_servings || 4} />
          </label>
          <label className="grid gap-1 text-sm font-bold">
            Dinner servings
            <input className="field" name="dinner_servings" type="number" min="1" defaultValue={row?.dinner_servings || 4} />
          </label>
          <label className="grid gap-1 text-sm font-bold">
            Email day
            <select className="field" name="meal_prep_email_day" defaultValue={row?.meal_prep_email_day ?? 0}>
              <option value="0">Sunday</option>
              <option value="1">Monday</option>
              <option value="2">Tuesday</option>
              <option value="3">Wednesday</option>
              <option value="4">Thursday</option>
              <option value="5">Friday</option>
              <option value="6">Saturday</option>
            </select>
          </label>
          <label className="grid gap-1 text-sm font-bold">
            Email time
            <input className="field" name="meal_prep_email_time" type="time" defaultValue={(row?.meal_prep_email_time || "09:00").slice(0, 5)} />
          </label>
        </div>
        <label className="grid gap-1 text-sm font-bold">
          Timezone
          <input className="field" name="timezone" defaultValue={row?.timezone || "America/Los_Angeles"} />
        </label>
        <button className="btn btn-primary">Save settings</button>
      </form>
    </div>
  );
}
