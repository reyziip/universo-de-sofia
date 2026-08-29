import { NextRequest } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { requireAuditRequest } from "@/lib/admin/audit/guard";
import { createPollingSSEResponse } from "@/lib/admin/audit/sse";
import {
  computeSessionStatus,
  sessionDurationMs,
  sessionProgressPercent,
  listSessions,
  getDashboardStats,
  maybeRunRetentionCleanup,
  type SessionFilters,
} from "@/lib/admin/audit/queries";
import { logAdminAction } from "@/lib/admin/audit/actionLog";

const PAGE_SIZE = 20;

/**
 * Versão "ao vivo" de GET /api/admin/audit/sessions + /stats combinadas
 * num único stream (seção "AO VIVO" do pedido) — mesmos filtros/página,
 * mesmo formato de linha que a rota REST já devolvia, só que empurrado
 * via SSE a cada poucos segundos em vez de uma busca única.
 */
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

  void maybeRunRetentionCleanup(supabase);
  if (page === 1 && !searchParams.get("q")) {
    void logAdminAction(supabase, "AREA_OPENED");
  }

  return createPollingSSEResponse(request, async () => {
    const [stats, { rows, total }] = await Promise.all([
      getDashboardStats(supabase),
      listSessions(supabase, filters, page, PAGE_SIZE),
    ]);

    return {
      stats,
      total,
      page,
      pageSize: PAGE_SIZE,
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
    };
  });
}
