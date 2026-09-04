import { createClient } from "@/lib/supabase/server";

export function mondayFor(date = new Date()) {
  const next = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = next.getUTCDay();
  const diff = (day + 6) % 7;
  next.setUTCDate(next.getUTCDate() - diff);
  return next.toISOString().slice(0, 10);
}

export async function getSignedImageUrl(path: string | null) {
  if (!path) return null;
  const supabase = await createClient();
  const { data } = await supabase.storage
    .from("recipe-images")
    .createSignedUrl(path, 60 * 60);
  return data?.signedUrl ?? null;
}

export function formatQuantity(value: number | null) {
  if (value === null || value === undefined) return "";
  return Number(value.toFixed(2)).toString();
}
