import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { requireAuditRequest } from "@/lib/admin/audit/guard";
import { logAdminAction } from "@/lib/admin/audit/actionLog";

const CONFIRMATION_PHRASE = "EXCLUIR TODAS AS SESSÕES";

/**
 * Apaga TODOS os dados de auditoria (session_devices + session_events) —
 * a ação mais destrutiva do painel. Exige a frase de confirmação exata
 * vinda do corpo da requisição, além das duas camadas de autenticação já
 * verificadas por requireAuditRequest — uma chamada acidental (ex.: um
 * clique duplo, um script) sem essa frase nunca apaga nada (seção 16:
 * "nunca permitir que uma ação acidental apague todos os registros").
 * Como sempre, `sessions`/`answers`/`gift_unlocks` (o progresso real de
 * cada visitante) nunca são tocados.
 */
export async function POST(request: NextRequest) {
  const unauthorized = requireAuditRequest(request);
  if (unauthorized) return unauthorized;

  const body = await request.json().catch(() => null);
  if (body?.confirm !== CONFIRMATION_PHRASE) {
    return NextResponse.json(
      { error: "Frase de confirmação incorreta. Nada foi excluído." },
      { status: 400 }
    );
  }

  const supabase = createServiceRoleClient();

  const [eventsResult, deviceResult] = await Promise.all([
    supabase.from("session_events").delete().not("id", "is", null),
    supabase.from("session_devices").delete().not("session_id", "is", null),
  ]);

  if (eventsResult.error || deviceResult.error) {
    return NextResponse.json({ error: "Erro ao excluir os registros." }, { status: 500 });
  }

  void logAdminAction(supabase, "SESSIONS_ALL_DELETED");

  return NextResponse.json({ ok: true });
}
