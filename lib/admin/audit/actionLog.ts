import type { SupabaseClient } from "@supabase/supabase-js";

export type AdminAuditAction =
  | "AREA_OPENED"
  | "SESSION_VIEWED"
  | "SESSION_DELETED"
  | "SESSIONS_BULK_DELETED"
  | "SESSIONS_ALL_DELETED"
  | "SESSIONS_EXPORTED"
  | "RETENTION_CHANGED";

/**
 * Log das ações do próprio admin dentro da área Sessões (seção 28 do
 * pedido) — nunca a senha, só o quê/quando. Best-effort: uma falha aqui
 * nunca deve impedir a ação real (ex.: excluir uma sessão) de acontecer.
 */
export async function logAdminAction(
  supabase: SupabaseClient,
  action: AdminAuditAction,
  target?: string,
  metadata?: Record<string, unknown>
): Promise<void> {
  try {
    await supabase.from("admin_audit_action_log").insert({
      action,
      target: target ?? null,
      metadata: metadata ?? {},
    });
  } catch {
    // best-effort — ver comentário acima.
  }
}
