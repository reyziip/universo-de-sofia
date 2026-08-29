import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { requireAuditRequest } from "@/lib/admin/audit/guard";
import { listSessions, type SessionFilters } from "@/lib/admin/audit/queries";
import { getSessionDetail } from "@/lib/admin/audit/detail";
import { logAdminAction } from "@/lib/admin/audit/actionLog";

const EXPORT_MAX_ROWS = 1000;

function csvEscape(value: unknown): string {
  const str = value === null || value === undefined ? "" : String(value);
  if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
}

function rowsToCsv(headers: string[], rows: (string | number | boolean | null)[][]): string {
  const lines = [headers.map(csvEscape).join(",")];
  for (const row of rows) {
    lines.push(row.map(csvEscape).join(","));
  }
  return lines.join("\n");
}

/**
 * Exportação administrativa (seção 15/23 do pedido). Nunca inclui
 * code_hash nem qualquer outro segredo — só os mesmos campos já visíveis
 * dentro do painel. `sessionId` exporta uma sessão específica (JSON com
 * o detalhe completo, incluindo timeline); sem ele, exporta a lista
 * resumida das sessões que baterem com os filtros atuais.
 */
export async function GET(request: NextRequest) {
  const unauthorized = requireAuditRequest(request);
  if (unauthorized) return unauthorized;

  const supabase = createServiceRoleClient();
  const { searchParams } = request.nextUrl;
  const format = searchParams.get("format") === "csv" ? "csv" : "json";
  const sessionId = searchParams.get("sessionId");

  if (sessionId) {
    const detail = await getSessionDetail(supabase, sessionId);
    if (!detail.found) {
      return NextResponse.json({ error: "Sessão não encontrada." }, { status: 404 });
    }

    void logAdminAction(supabase, "SESSIONS_EXPORTED", sessionId, { format });

    const body = format === "csv" ? sessionDetailToCsv(detail) : JSON.stringify(detail, null, 2);
    return new NextResponse(body, {
      headers: {
        "Content-Type": format === "csv" ? "text/csv; charset=utf-8" : "application/json",
        "Content-Disposition": `attachment; filename="sessao-${sessionId}.${format}"`,
      },
    });
  }

  const filters: SessionFilters = {
    status: (searchParams.get("status") as SessionFilters["status"]) ?? "all",
    deviceType: (searchParams.get("device") as SessionFilters["deviceType"]) ?? "all",
    dateRange: (searchParams.get("range") as SessionFilters["dateRange"]) ?? "all",
    chapter: searchParams.get("chapter") ? Number(searchParams.get("chapter")) : undefined,
    gift: searchParams.get("gift") ? Number(searchParams.get("gift")) : undefined,
    search: searchParams.get("q") ?? undefined,
  };

  const { rows } = await listSessions(supabase, filters, 1, EXPORT_MAX_ROWS);

  void logAdminAction(supabase, "SESSIONS_EXPORTED", "list", { format, count: rows.length });

  if (format === "csv") {
    const headers = [
      "session_id",
      "visitor_id",
      "created_at",
      "last_event_at",
      "device_type",
      "os",
      "browser",
      "ip",
      "entry_path",
      "current_chapter",
      "unlocked_gifts_count",
      "final_letter_unlocked",
    ];
    const csvRows = rows.map((row) => [
      row.session_id,
      row.visitor_id,
      row.created_at,
      row.last_event_at,
      row.device_type,
      row.os,
      row.browser,
      row.ip,
      row.entry_path,
      row.sessions.current_chapter,
      row.sessions.unlocked_gifts.length,
      row.sessions.final_letter_unlocked,
    ]);

    return new NextResponse(rowsToCsv(headers, csvRows), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="sessoes.csv"',
      },
    });
  }

  return NextResponse.json({
    exportedAt: new Date().toISOString(),
    count: rows.length,
    sessions: rows.map((row) => ({
      sessionId: row.session_id,
      visitorId: row.visitor_id,
      createdAt: row.created_at,
      lastEventAt: row.last_event_at,
      deviceType: row.device_type,
      os: row.os,
      browser: row.browser,
      ip: row.ip,
      entryPath: row.entry_path,
      currentChapter: row.sessions.current_chapter,
      unlockedGiftsCount: row.sessions.unlocked_gifts.length,
      finalLetterUnlocked: row.sessions.final_letter_unlocked,
    })),
  });
}

function sessionDetailToCsv(detail: Awaited<ReturnType<typeof getSessionDetail>>): string {
  const headers = ["campo", "valor"];
  const rows: (string | number | boolean | null)[][] = [
    ["session_id", detail.summary?.sessionId ?? ""],
    ["visitor_id", detail.summary?.visitorId ?? ""],
    ["criada_em", detail.summary?.createdAt ?? ""],
    ["ultima_atividade", detail.summary?.lastEventAt ?? ""],
    ["status", detail.summary?.status ?? ""],
    ["progresso_percent", detail.summary?.progressPercent ?? ""],
    ["dispositivo", detail.device?.deviceType ?? ""],
    ["sistema_operacional", detail.device?.os ?? ""],
    ["navegador", detail.device?.browser ?? ""],
    ["ip", detail.device?.ip ?? ""],
    ["capitulo_atual", detail.progress?.currentChapter ?? ""],
    ["presentes_desbloqueados", detail.progress?.unlockedGiftsCount ?? ""],
    ["carta_final_desbloqueada", detail.progress?.finalLetterUnlocked ?? ""],
    ["quiz_acertos", detail.quiz?.correctCount ?? ""],
    ["quiz_total_respondido", detail.quiz?.totalAnswered ?? ""],
  ];
  return rowsToCsv(headers, rows);
}
