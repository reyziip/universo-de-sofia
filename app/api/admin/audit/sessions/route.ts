import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { requireAuditRequest } from "@/lib/admin/audit/guard";
import {
  computeSessionStatus,
  sessionDurationMs,
  sessionProgressPercent,
  listSessions,
  maybeRunRetentionCleanup,
  type SessionFilters,
} from "@/lib/admin/audit/queries";
import { logAdminAction } from "@/lib/admin/audit/actionLog";

const PAGE_SIZE = 20;

export async function GET(request: NextRequest) {
  const unauthorized = requireAuditRequest(request);
  if (unauthorized) return unauthorized;

  const supabase = createServiceRoleClient();
  const { searchParams } = request.nextUrl;

  const filters: SessionFilters = {
    status: (searchParams.get("status") as SessionFilters["status"]) ?? "all",
    deviceType: (searchParams.get("device") as SessionFilters["deviceType"]) ?? "all",
    dateRange: (searchParams.get("range") as SessionFilters["dateRange"]) ?? "all",
    chapter: searchParams.get("chapter") ? Number(searchParams.get("chapter")) : undefined,
    gift: searchParams.get("gift") ? Number(searchParams.get("gift")) : undefined,
    search: searchParams.get("q") ?? undefined,
  };

  const page = Math.max(1, Number(searchParams.get("page") ?? 1));

  // Não bloqueia a resposta: limpeza (se aplicável) roda em paralelo com a
  // listagem, best-effort — nunca atrasa o admin nem, muito menos, um
  // visitante (esta rota só é alcançada pela área já duplamente protegida).
  void maybeRunRetentionCleanup(supabase);

  const { rows, total } = await listSessions(supabase, filters, page, PAGE_SIZE);

  if (page === 1 && !searchParams.get("q")) {
    void logAdminAction(supabase, "AREA_OPENED");
  }

  return NextResponse.json({
    rows: rows.map((row) => ({
      sessionId: row.session_id,
      visitorId: row.visitor_id,
      createdAt: row.created_at,
      lastEventAt: row.last_event_at,
      status: computeSessionStatus(row),
      durationMs: sessionDurationMs(row),
      progressPercent: sessionProgressPercent(row.sessions),
      deviceType: row.device_type,
      os: row.os,
      browser: row.browser,
      ip: row.ip,
      entryPath: row.entry_path,
      currentChapter: row.sessions.current_chapter,
      unlockedGiftsCount: row.sessions.unlocked_gifts.length,
      finalLetterUnlocked: row.sessions.final_letter_unlocked,
    })),
    total,
    page,
    pageSize: PAGE_SIZE,
  });
}
