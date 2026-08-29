import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { requireSession } from "@/lib/session/session";

/**
 * Complementa o registro feito no proxy.ts (que só tem acesso a
 * cabeçalhos HTTP) com dados que só existem no navegador: resolução de
 * tela, timezone e idioma configurado (seção 6 do pedido). Chamado uma
 * única vez por carregamento de página pelo <DeviceInfoBeacon /> no
 * layout raiz — nunca bloqueia nada da experiência (ver componente): a
 * chamada é best-effort e o resultado nunca é aguardado pela UI.
 */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (!body) return NextResponse.json({ ok: true });

  const supabase = createServiceRoleClient();
  const session = await requireSession(request, supabase);
  if (!session) return NextResponse.json({ ok: true });

  const screenWidth = Number.isFinite(body.screenWidth) ? Math.round(body.screenWidth) : null;
  const screenHeight = Number.isFinite(body.screenHeight) ? Math.round(body.screenHeight) : null;
  const timezone = typeof body.timezone === "string" ? body.timezone.slice(0, 100) : null;
  const language = typeof body.language === "string" ? body.language.slice(0, 35) : null;

  try {
    await supabase
      .from("session_devices")
      .update({
        ...(screenWidth ? { screen_width: screenWidth } : {}),
        ...(screenHeight ? { screen_height: screenHeight } : {}),
        ...(timezone ? { timezone } : {}),
        ...(language ? { language } : {}),
      })
      .eq("session_id", session.id);
  } catch {
    // best-effort — ver comentário do componente que chama esta rota.
  }

  return NextResponse.json({ ok: true });
}
