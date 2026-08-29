import type { SupabaseClient } from "@supabase/supabase-js";
import { computeJourneyProgress } from "@/lib/progress/journey";
import { EVENT_TYPES } from "@/lib/tracking/eventTypes";
import { shortId as shortIdBase } from "./format";

// Sessão é considerada "ativa" se algo aconteceu nela nos últimos 10
// minutos; passado isso, sem um encerramento explícito, vira "abandonada".
const ACTIVE_WINDOW_MS = 10 * 60 * 1000;

export type SessionStatus = "ativa" | "encerrada" | "abandonada";

export const shortId = shortIdBase;

export type DeviceRow = {
  session_id: string;
  visitor_id: string;
  ip: string | null;
  user_agent: string | null;
  device_type: "mobile" | "tablet" | "desktop" | "unknown";
  os: string | null;
  browser: string | null;
  screen_width: number | null;
  screen_height: number | null;
  language: string | null;
  timezone: string | null;
  entry_path: string | null;
  last_event_at: string;
  ended_at: string | null;
  created_at: string;
};

export type SessionProgressRow = {
  id: string;
  current_chapter: number;
  correct_answers: number;
  unlocked_pieces: number[];
  unlocked_gifts: number[];
  helena_unlocked: boolean;
  laura_unlocked: boolean;
  nasa_selected_item_id: string | null;
  final_photo_unlocked: boolean;
  final_letter_unlocked: boolean;
  created_at: string;
  updated_at: string;
};

export type SessionWithDevice = DeviceRow & { sessions: SessionProgressRow };

export function computeSessionStatus(row: SessionWithDevice): SessionStatus {
  if (row.ended_at || row.sessions.final_letter_unlocked) return "encerrada";
  const elapsed = Date.now() - new Date(row.last_event_at).getTime();
  return elapsed < ACTIVE_WINDOW_MS ? "ativa" : "abandonada";
}

export function sessionDurationMs(row: SessionWithDevice): number {
  const end = row.ended_at ?? row.last_event_at;
  return Math.max(0, new Date(end).getTime() - new Date(row.created_at).getTime());
}


export function sessionProgressPercent(session: SessionProgressRow): number {
  return computeJourneyProgress({
    unlockedPiecesCount: session.unlocked_pieces.length,
    unlockedGifts: session.unlocked_gifts,
    nasaSelected: Boolean(session.nasa_selected_item_id),
    finalLetterUnlocked: session.final_letter_unlocked,
  }).percent;
}

const DEVICE_SELECT = `
  session_id, visitor_id, ip, user_agent, device_type, os, browser,
  screen_width, screen_height, language, timezone, entry_path,
  last_event_at, ended_at, created_at,
  sessions!inner (
    id, current_chapter, correct_answers, unlocked_pieces, unlocked_gifts,
    helena_unlocked, laura_unlocked, nasa_selected_item_id,
    final_photo_unlocked, final_letter_unlocked, created_at, updated_at
  )
`;

export type SessionFilters = {
  status?: SessionStatus | "all";
  deviceType?: DeviceRow["device_type"] | "all";
  chapter?: number;
  gift?: number;
  dateRange?: "today" | "24h" | "7d" | "all";
  search?: string;
};

export type SessionListResult = {
  rows: SessionWithDevice[];
  total: number;
};

// Limite de segurança: nunca varre mais que isto de uma vez, mesmo com
// filtros amplos — para um site de um único evento/pessoa, é folga de
// sobra; protege contra a tabela crescer sem limite algum dia.
const MAX_SCAN_ROWS = 1000;

/**
 * Lista sessões com filtros e paginação. status/dateRange dependem de um
 * valor calculado (não de uma coluna), então a filtragem final acontece
 * em memória depois de uma única busca já limitada por data/dispositivo/
 * capítulo/presente no banco — nunca traz eventos, só o resumo de cada
 * sessão (seção 19: "buscar detalhes somente quando uma sessão for
 * aberta").
 */
export async function listSessions(
  supabase: SupabaseClient,
  filters: SessionFilters,
  page: number,
  pageSize: number
): Promise<SessionListResult> {
  let query = supabase.from("session_devices").select(DEVICE_SELECT).limit(MAX_SCAN_ROWS);

  if (filters.deviceType && filters.deviceType !== "all") {
    query = query.eq("device_type", filters.deviceType);
  }

  if (filters.dateRange && filters.dateRange !== "all") {
    const since = new Date();
    if (filters.dateRange === "today") since.setHours(0, 0, 0, 0);
    else if (filters.dateRange === "24h") since.setTime(Date.now() - 24 * 60 * 60 * 1000);
    else if (filters.dateRange === "7d") since.setTime(Date.now() - 7 * 24 * 60 * 60 * 1000);
    query = query.gte("created_at", since.toISOString());
  }

  if (filters.chapter) {
    query = query.eq("sessions.current_chapter", filters.chapter);
  }

  if (filters.gift) {
    query = query.contains("sessions.unlocked_gifts", [filters.gift]);
  }

  query = query.order("created_at", { ascending: false });

  const { data, error } = await query.returns<SessionWithDevice[]>();
  if (error || !data) return { rows: [], total: 0 };

  let rows = data;

  if (filters.status && filters.status !== "all") {
    rows = rows.filter((row) => computeSessionStatus(row) === filters.status);
  }

  if (filters.search?.trim()) {
    const term = filters.search.trim().toLowerCase();
    rows = rows.filter((row) => {
      return (
        row.sessions.id.toLowerCase().includes(term) ||
        shortId(row.sessions.id).toLowerCase().includes(term) ||
        row.visitor_id.toLowerCase().includes(term) ||
        shortId(row.visitor_id).toLowerCase().includes(term) ||
        (row.ip ?? "").toLowerCase().includes(term) ||
        (row.os ?? "").toLowerCase().includes(term) ||
        (row.browser ?? "").toLowerCase().includes(term) ||
        row.device_type.toLowerCase().includes(term)
      );
    });
  }

  const total = rows.length;
  const start = (page - 1) * pageSize;
  const paged = rows.slice(start, start + pageSize);

  return { rows: paged, total };
}

export type DashboardStats = {
  totalSessions: number;
  activeSessions: number;
  uniqueVisitors: number;
  averageDurationMs: number;
  topChapters: { chapter: number; count: number }[];
  giftsUnlocked: number;
  codeAttempts: number;
  completionRatePercent: number;
};

export async function getDashboardStats(supabase: SupabaseClient): Promise<DashboardStats> {
  const { data } = await supabase
    .from("session_devices")
    .select(
      `session_id, last_event_at, ended_at, visitor_id, created_at,
       sessions!inner (current_chapter, unlocked_gifts, final_letter_unlocked)`
    )
    .limit(MAX_SCAN_ROWS)
    .returns<SessionWithDevice[]>();

  const rows = data ?? [];
  const totalSessions = rows.length;
  const activeSessions = rows.filter((row) => computeSessionStatus(row) === "ativa").length;
  const uniqueVisitors = new Set(rows.map((row) => row.visitor_id)).size;
  const averageDurationMs = totalSessions
    ? rows.reduce((sum, row) => sum + sessionDurationMs(row), 0) / totalSessions
    : 0;

  const chapterCounts = new Map<number, number>();
  for (const row of rows) {
    const chapter = row.sessions.current_chapter;
    chapterCounts.set(chapter, (chapterCounts.get(chapter) ?? 0) + 1);
  }
  const topChapters = Array.from(chapterCounts.entries())
    .map(([chapter, count]) => ({ chapter, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const giftsUnlocked = rows.reduce((sum, row) => sum + row.sessions.unlocked_gifts.length, 0);
  const completedSessions = rows.filter((row) => row.sessions.final_letter_unlocked).length;
  const completionRatePercent = totalSessions
    ? Math.round((completedSessions / totalSessions) * 100)
    : 0;

  const { count: codeAttempts } = await supabase
    .from("session_events")
    .select("id", { count: "exact", head: true })
    .in("event_type", [EVENT_TYPES.PRESENT_CODE_ATTEMPT, EVENT_TYPES.LETTER_CODE_ATTEMPT]);

  return {
    totalSessions,
    activeSessions,
    uniqueVisitors,
    averageDurationMs,
    topChapters,
    giftsUnlocked,
    codeAttempts: codeAttempts ?? 0,
    completionRatePercent,
  };
}

/**
 * Limpeza automática de retenção (seção 22 do pedido) — só roda de fato
 * quando a última vez que rodou já passou de 1h, e só é chamada a partir
 * das próprias rotas da área Sessões (nunca durante a navegação de um
 * visitante comum). `session_retention_days` nulo = manter indefinidamente,
 * comportamento padrão, nada é apagado.
 */
export async function maybeRunRetentionCleanup(supabase: SupabaseClient): Promise<void> {
  try {
    const { data: settings } = await supabase
      .from("site_settings")
      .select("id, session_retention_days, session_retention_last_cleanup_at")
      .maybeSingle();

    if (!settings?.session_retention_days) return;

    const lastCleanup = settings.session_retention_last_cleanup_at
      ? new Date(settings.session_retention_last_cleanup_at).getTime()
      : 0;
    if (Date.now() - lastCleanup < 60 * 60 * 1000) return;

    const cutoff = new Date(
      Date.now() - settings.session_retention_days * 24 * 60 * 60 * 1000
    ).toISOString();

    await Promise.all([
      supabase.from("session_events").delete().lt("created_at", cutoff),
      supabase.from("session_devices").delete().lt("created_at", cutoff),
    ]);

    await supabase
      .from("site_settings")
      .update({ session_retention_last_cleanup_at: new Date().toISOString() })
      .eq("id", settings.id);
  } catch {
    // Limpeza é best-effort — nunca deve derrubar a listagem de sessões.
  }
}
