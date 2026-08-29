import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { requireAuditRequest } from "@/lib/admin/audit/guard";
import { logAdminAction } from "@/lib/admin/audit/actionLog";

const ALLOWED_DAYS = [7, 30, 90, 180];

export async function GET(request: NextRequest) {
  const unauthorized = requireAuditRequest(request);
  if (unauthorized) return unauthorized;

  const supabase = createServiceRoleClient();
  const { data } = await supabase
    .from("site_settings")
    .select("session_retention_days")
    .maybeSingle();

  return NextResponse.json({ retentionDays: data?.session_retention_days ?? null });
}

/**
 * Define por quanto tempo manter os dados de auditoria (session_devices +
 * session_events) — `null`/`0` = manter indefinidamente, comportamento
 * atual do site. A limpeza de fato acontece de forma preguiçosa (ver
 * maybeRunRetentionCleanup), disparada só quando o próprio admin abre a
 * área — nunca durante a navegação de um visitante comum (seção 22).
 */
export async function POST(request: NextRequest) {
  const unauthorized = requireAuditRequest(request);
  if (unauthorized) return unauthorized;

  const body = await request.json().catch(() => null);
  const raw = body?.retentionDays;
  const retentionDays = raw === null || raw === undefined ? null : Number(raw);

  if (retentionDays !== null && !ALLOWED_DAYS.includes(retentionDays)) {
    return NextResponse.json({ error: "Valor de retenção inválido." }, { status: 400 });
  }

  const supabase = createServiceRoleClient();
  const { data: existing } = await supabase.from("site_settings").select("id").maybeSingle();

  const values = { session_retention_days: retentionDays };

  const { error } = existing
    ? await supabase.from("site_settings").update(values).eq("id", existing.id)
    : await supabase.from("site_settings").insert(values);

  if (error) {
    return NextResponse.json({ error: "Erro ao salvar retenção." }, { status: 500 });
  }

  void logAdminAction(supabase, "RETENTION_CHANGED", undefined, { retentionDays });

  return NextResponse.json({ ok: true, retentionDays });
}
