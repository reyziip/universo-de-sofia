import type { SupabaseClient } from "@supabase/supabase-js";
import type { EventType } from "./eventTypes";
import { EVENT_TYPES } from "./eventTypes";

export type TrackEventInput = {
  sessionId: string;
  visitorId?: string | null;
  type: EventType;
  chapterOrderIndex?: number | null;
  giftNumber?: number | null;
  questionId?: string | null;
  metadata?: Record<string, unknown>;
};

/**
 * Registra um evento da jornada para o painel ADMIN → Configurações →
 * Sessões (seção 21 do pedido). Chamado a partir das rotas de API já
 * existentes (respostas do quiz, tentativas de presente, capítulos
 * abertos, etc.) — nunca do cliente diretamente, então nunca compete por
 * uma requisição de rede extra na experiência da Sofia.
 *
 * REGRA ABSOLUTA (seção 22): isto nunca pode quebrar nem atrasar
 * perceptivelmente a experiência principal. Qualquer erro aqui dentro é
 * engolido — o pior cenário é um evento não ser registrado, nunca uma
 * resposta de API falhando por causa do tracking. Por isso os chamadores
 * disparam isto com `void trackEvent(...)` (fire-and-forget) ou, quando a
 * ordem de resposta já depende do await de qualquer forma, com um
 * `.catch(() => {})` equivalente aqui dentro — nunca deixe uma promise
 * rejeitada subir para quem chamou.
 */
export async function trackEvent(
  supabase: SupabaseClient,
  input: TrackEventInput
): Promise<void> {
  try {
    const insertPromise = supabase.from("session_events").insert({
      session_id: input.sessionId,
      visitor_id: input.visitorId ?? null,
      event_type: input.type,
      chapter_order_index: input.chapterOrderIndex ?? null,
      gift_number: input.giftNumber ?? null,
      question_id: input.questionId ?? null,
      metadata: input.metadata ?? {},
    });

    const touchPromise = supabase
      .from("session_devices")
      .update({
        last_event_at: new Date().toISOString(),
        ...(input.type === EVENT_TYPES.SESSION_ENDED
          ? { ended_at: new Date().toISOString() }
          : {}),
      })
      .eq("session_id", input.sessionId);

    await Promise.all([insertPromise, touchPromise]);
  } catch {
    // Nunca deixa uma falha de tracking afetar a experiência real —
    // ver o comentário acima. Sem log de erro aqui de propósito (isto
    // roda a cada resposta de quiz/tentativa de presente; um console.error
    // constante por instabilidade pontual do banco só faria ruído).
  }
}

/**
 * Igual a trackEvent, mas só grava se este tipo de evento ainda não
 * existir para a sessão — usado para marcos que só devem aparecer uma vez
 * na timeline (ex.: EXPERIENCE_STARTED). Uma consulta extra, mas só
 * chamada nos pontos específicos que precisam dessa garantia, nunca em
 * todo evento.
 */
export async function trackEventOnce(
  supabase: SupabaseClient,
  input: TrackEventInput
): Promise<void> {
  try {
    const { data: existing } = await supabase
      .from("session_events")
      .select("id")
      .eq("session_id", input.sessionId)
      .eq("event_type", input.type)
      .limit(1)
      .maybeSingle();

    if (existing) return;

    await trackEvent(supabase, input);
  } catch {
    // best-effort — ver comentário acima.
  }
}
