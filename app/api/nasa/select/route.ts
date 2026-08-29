import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { requireSession } from "@/lib/session/session";
import { getVisitorId } from "@/lib/tracking/visitorId";
import { trackEvent } from "@/lib/tracking/trackEvent";
import { EVENT_TYPES } from "@/lib/tracking/eventTypes";

/**
 * Guarda a imagem favorita de Sofia na galeria da NASA. Não existe
 * resposta errada (seção 12) — qualquer item pode ser escolhido, e a
 * escolha pode ser trocada enquanto ela não seguir em frente.
 */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const itemId = body?.itemId;

  if (typeof itemId !== "string") {
    return NextResponse.json({ error: "Requisição inválida." }, { status: 400 });
  }

  const supabase = createServiceRoleClient();
  const session = await requireSession(request, supabase);

  if (!session) {
    return NextResponse.json({ error: "Sessão não encontrada." }, { status: 401 });
  }

  const { data: item, error: itemError } = await supabase
    .from("nasa_items")
    .select("id")
    .eq("id", itemId)
    .maybeSingle();

  if (itemError || !item) {
    return NextResponse.json({ error: "Item não encontrado." }, { status: 404 });
  }

  const { error: updateError } = await supabase
    .from("sessions")
    .update({ nasa_selected_item_id: itemId })
    .eq("id", session.id);

  if (updateError) {
    return NextResponse.json({ error: "Erro ao salvar escolha." }, { status: 500 });
  }

  void trackEvent(supabase, {
    sessionId: session.id,
    visitorId: getVisitorId(request),
    type: EVENT_TYPES.NASA_ITEM_SELECTED,
    metadata: { itemId },
  });

  return NextResponse.json({ ok: true });
}
