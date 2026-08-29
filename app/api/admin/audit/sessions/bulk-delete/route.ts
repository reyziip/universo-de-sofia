import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { requireAuditRequest } from "@/lib/admin/audit/guard";
import { logAdminAction } from "@/lib/admin/audit/actionLog";

const MAX_BULK_DELETE = 200;

/**
 * Exclui os dados de auditoria (session_devices + session_events) de
 * várias sessões escolhidas de uma vez — nunca a linha em `sessions`
 * (mesma regra da exclusão individual). Exige uma lista explícita de
 * IDs vinda do cliente (nunca "todas que baterem com o filtro atual" —
 * isso é a rota separada /delete-all, com confirmação própria), e um
 * teto de segurança contra um payload absurdo por engano.
 */
export async function POST(request: NextRequest) {
  const unauthorized = requireAuditRequest(request);
  if (unauthorized) return unauthorized;

  const body = await request.json().catch(() => null);
  const ids = Array.isArray(body?.sessionIds) ? body.sessionIds : null;

  if (!ids || ids.length === 0 || !ids.every((id: unknown) => typeof id === "string")) {
    return NextResponse.json({ error: "Selecione ao menos uma sessão." }, { status: 400 });
  }

  if (ids.length > MAX_BULK_DELETE) {
    return NextResponse.json(
      { error: `Selecione no máximo ${MAX_BULK_DELETE} sessões por vez.` },
      { status: 400 }
    );
  }

  const supabase = createServiceRoleClient();

  const [eventsResult, deviceResult] = await Promise.all([
    supabase.from("session_events").delete().in("session_id", ids),
    supabase.from("session_devices").delete().in("session_id", ids),
  ]);

  if (eventsResult.error || deviceResult.error) {
    return NextResponse.json({ error: "Erro ao excluir sessões." }, { status: 500 });
  }

  void logAdminAction(supabase, "SESSIONS_BULK_DELETED", undefined, { count: ids.length });

  return NextResponse.json({ ok: true, deleted: ids.length });
}
