import type { SupabaseClient } from "@supabase/supabase-js";

export const DEFAULT_MAIN_PHOTO = "/images/placeholder-photo.svg";

/**
 * Fotografia principal usada no quebra-cabeça e nas telas de revelação.
 * Editável pelo painel /admin (experiences.main_photo_url); cai no
 * placeholder enquanto não for definida.
 */
export async function getMainPhotoUrl(supabase: SupabaseClient): Promise<string> {
  const { data } = await supabase.from("experiences").select("main_photo_url").maybeSingle();
  return data?.main_photo_url || DEFAULT_MAIN_PHOTO;
}
