import type { SupabaseClient } from "@supabase/supabase-js";

const RECOVERY_WINDOW_DAYS = 30;

export type RecoveredDevice = {
  sessionId: string;
  visitorId: string;
};

/**
 * Fallback para quando o cookie de sessão se perde (ex.: navegador in-app
 * do WhatsApp/Instagram, ou modo privado, que não persistem cookies entre
 * aberturas — é o que causa "não registrar corretamente" no celular).
 * Reconhece o mesmo aparelho por IP + User-Agent exatos (os dois já
 * capturados em session_devices desde a primeira visita), sem depender de
 * nenhum armazenamento no navegador, então funciona igual em PC e
 * celular. Janela de 30 dias: reduz a chance de um match antigo e
 * irrelevante coincidir (ex.: IP compartilhado por CGNAT em rede móvel).
 */
export async function findRecentSessionByFingerprint(
  supabase: SupabaseClient,
  ip: string | null,
  userAgent: string | null
): Promise<RecoveredDevice | null> {
  if (!ip || !userAgent) return null;

  const cutoff = new Date(Date.now() - RECOVERY_WINDOW_DAYS * 24 * 60 * 60 * 1000).toISOString();

  const { data } = await supabase
    .from("session_devices")
    .select("session_id, visitor_id")
    .eq("ip", ip)
    .eq("user_agent", userAgent)
    .gte("last_event_at", cutoff)
    .order("last_event_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!data) return null;
  return { sessionId: data.session_id, visitorId: data.visitor_id };
}
