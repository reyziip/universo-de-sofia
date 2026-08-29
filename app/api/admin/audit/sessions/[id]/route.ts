import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { requireAuditRequest } from "@/lib/admin/audit/guard";
import { getSessionDetail } from "@/lib/admin/audit/detail";
import { logAdminAction } from "@/lib/admin/audit/actionLog";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const unauthorized = requireAuditRequest(request);
  if (unauthorized) return unauthorized;

  const { id } = await params;
  const supabase = createServiceRoleClient();
  const detail = await getSessionDetail(supabase, id);

  if (!detail.found) {
    return NextResponse.json({ found: false }, { status: 404 });
  }

  void logAdminAction(supabase, "SESSION_VIEWED", id);

  return NextResponse.json(detail);
}

/**
 * Exclui só os DADOS DE AUDITORIA desta sessão (session_devices +
 * session_events) — nunca a linha em `sessions` nem seu progresso
 * (respostas, presentes desbloqueados). Se o cookie dessa pessoa ainda
 * estiver ativo no aparelho dela, a experiência continua funcionando
 * normalmente; só some do painel de Sessões.
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const unauthorized = requireAuditRequest(request);
  if (unauthorized) return unauthorized;

  const { id } = await params;
  const supabase = createServiceRoleClient();

  const [eventsResult, deviceResult] = await Promise.all([
    supabase.from("session_events").delete().eq("session_id", id),
    supabase.from("session_devices").delete().eq("session_id", id),
  ]);

  if (eventsResult.error || deviceResult.error) {
    return NextResponse.json({ error: "Erro ao excluir sessão." }, { status: 500 });
  }

  void logAdminAction(supabase, "SESSION_DELETED", id);

  return NextResponse.json({ ok: true });
}
