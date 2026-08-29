import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { requireSession } from "@/lib/session/session";
import { resetSessionProgress } from "@/lib/session/resetProgress";
import { getVisitorId } from "@/lib/tracking/visitorId";
import { trackEvent } from "@/lib/tracking/trackEvent";
import { EVENT_TYPES } from "@/lib/tracking/eventTypes";

/**
 * Reseta o progresso da sessão atual quando a pessoa termina a experiência
 * inteira e escolhe "Retornar ao início da experiência" no encerramento.
 * Sem senha, de propósito: diferente do "Recomeçar" da engrenagem (que
 * existe para evitar reinícios acidentais no meio do caminho), este botão
 * só aparece depois que tudo já foi concluído — é a conclusão natural da
 * jornada, não uma ação sensível.
 * Sem sessão (cookie ausente/expirado), não há nada para resetar — a
 * próxima visita já começa do zero de qualquer forma.
 */
export async function POST(request: NextRequest) {
  const supabase = createServiceRoleClient();
  const session = await requireSession(request, supabase);

  if (!session) {
    return NextResponse.json({ ok: true });
  }

  // Marca o fim da jornada na auditoria ANTES de resetar o progresso —
  // reset apaga `answers`/`gift_unlocks` (ver resetSessionProgress), mas
  // a timeline em session_events não é tocada, então o histórico
  // completo desta sessão continua disponível no painel depois. Aguardado
  // (não fire-and-forget): evento raro (só uma vez, ao concluir tudo),
  // então vale a garantia de que fica gravado.
  await trackEvent(supabase, {
    sessionId: session.id,
    visitorId: getVisitorId(request),
    type: EVENT_TYPES.SESSION_ENDED,
  });

  const { error } = await resetSessionProgress(supabase, session.id);
  if (error) {
    return NextResponse.json({ error: "Erro ao reiniciar a experiência." }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
