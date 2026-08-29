/**
 * Funções de formatação puras (sem Supabase, sem `server-only`) — podem
 * ser importadas tanto pelas rotas de API (lib/admin/audit/queries.ts)
 * quanto pelos componentes "use client" do painel, sem arrastar nada do
 * servidor para o bundle do navegador.
 */

export function shortId(id: string): string {
  return id.replace(/-/g, "").slice(0, 8).toUpperCase();
}

export function formatDurationShort(ms: number): string {
  const totalMinutes = Math.round(ms / 60000);
  if (totalMinutes < 1) return "menos de 1 min";
  if (totalMinutes < 60) return `${totalMinutes} min`;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return minutes > 0 ? `${hours}h ${minutes}min` : `${hours}h`;
}

export function formatDateTime(value: string | null): string {
  if (!value) return "—";
  return new Date(value).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatTime(value: string | null): string {
  if (!value) return "—";
  return new Date(value).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

export function formatClock(value: string, sinceValue: string): string {
  // "00:04:32" decorrido desde o início da sessão — formato pedido na
  // timeline (seção 7).
  const ms = Math.max(0, new Date(value).getTime() - new Date(sinceValue).getTime());
  const totalSeconds = Math.floor(ms / 1000);
  const hh = String(Math.floor(totalSeconds / 3600)).padStart(2, "0");
  const mm = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, "0");
  const ss = String(totalSeconds % 60).padStart(2, "0");
  return `${hh}:${mm}:${ss}`;
}

export const STATUS_LABEL: Record<"ativa" | "encerrada" | "abandonada", string> = {
  ativa: "Sessão ativa",
  encerrada: "Sessão encerrada",
  abandonada: "Sessão abandonada",
};

export const STATUS_DOT_CLASS: Record<"ativa" | "encerrada" | "abandonada", string> = {
  ativa: "bg-lilac",
  encerrada: "bg-silver/40",
  abandonada: "bg-rose/70",
};

export const DEVICE_ICON: Record<string, string> = {
  mobile: "📱",
  tablet: "📱",
  desktop: "💻",
  unknown: "🖥️",
};
