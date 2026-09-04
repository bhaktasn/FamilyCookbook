import { createClient } from "@/lib/supabase/server";
import type { Family } from "@/lib/types";
import RecipeForm from "./recipe-form";

export default async function NewRecipePage({
  params,
}: {
  params: Promise<{ familyId: string }>;
}) {
  const { familyId } = await params;
  const supabase = await createClient();
  const { data: families } = await supabase.from("families").select("*").order("name");

  return <RecipeForm familyId={familyId} families={(families as Family[] | null) ?? []} />;
}
