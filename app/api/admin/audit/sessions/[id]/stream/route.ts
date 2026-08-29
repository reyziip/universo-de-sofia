import { NextRequest } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { requireAuditRequest } from "@/lib/admin/audit/guard";
import { createPollingSSEResponse } from "@/lib/admin/audit/sse";
import { getSessionDetail } from "@/lib/admin/audit/detail";
import { logAdminAction } from "@/lib/admin/audit/actionLog";

/**
 * Versão "ao vivo" de GET /api/admin/audit/sessions/[id]: mesmo payload
 * (summary/device/progress/quiz/gifts/timeline), empurrado via SSE a cada
 * poucos segundos para a tela de detalhe crescer sozinha (timeline,
 * tentativas de código, capítulo atual) sem precisar recarregar.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const unauthorized = requireAuditRequest(request);
  if (unauthorized) return unauthorized;

  const { id } = await params;
  const supabase = createServiceRoleClient();

  void logAdminAction(supabase, "SESSION_VIEWED", id);

  return createPollingSSEResponse(request, () => getSessionDetail(supabase, id));
}
