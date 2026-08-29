import { NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { getSiteSettings } from "@/lib/settings/getSiteSettings";

/**
 * Configurações públicas de comportamento do site (site_settings) — sem
 * nada sensível aqui, só ligado/desligado e intensidades de efeitos
 * visuais/áudio. Buscada pelo cliente (ver SiteSettingsProvider) em vez de
 * pelo servidor no layout raiz: muitas páginas do site são pré-renderizadas
 * como estáticas (por performance) e ficam em cache por minutos — se as
 * configurações fossem lidas ali, uma mudança do admin ficaria "congelada"
 * até o cache expirar. Buscando aqui, cada carregamento de página pega o
 * valor atual de verdade, sem abrir mão do HTML estático rápido.
 */
export async function GET() {
  const supabase = createServiceRoleClient();
  const [settings, { data: experience }] = await Promise.all([
    getSiteSettings(supabase),
    supabase.from("experiences").select("background_music_url").maybeSingle(),
  ]);

  return NextResponse.json(
    {
      settings,
      backgroundMusicUrl: experience?.background_music_url ?? null,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
