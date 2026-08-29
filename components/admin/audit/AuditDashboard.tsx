"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { useIsMobile } from "@/lib/hooks/useIsMobile";
import {
  shortId,
  formatDurationShort,
  formatDateTime,
  STATUS_LABEL,
  STATUS_DOT_CLASS,
  DEVICE_ICON,
} from "@/lib/admin/audit/format";
import { Modal } from "@/components/admin/Modal";

type SessionRow = {
  sessionId: string;
  visitorId: string;
  createdAt: string;
  lastEventAt: string;
  status: "ativa" | "encerrada" | "abandonada";
  durationMs: number;
  progressPercent: number;
  deviceType: string;
  os: string | null;
  browser: string | null;
  ip: string | null;
  entryPath: string | null;
  currentChapter: number;
  unlockedGiftsCount: number;
  finalLetterUnlocked: boolean;
};

type Stats = {
  totalSessions: number;
  activeSessions: number;
  uniqueVisitors: number;
  averageDurationMs: number;
  topChapters: { chapter: number; count: number }[];
  giftsUnlocked: number;
  codeAttempts: number;
  completionRatePercent: number;
};

type Filters = {
  status: string;
  device: string;
  range: string;
  chapter: string;
  gift: string;
  q: string;
};

const DEFAULT_FILTERS: Filters = {
  status: "all",
  device: "all",
  range: "all",
  chapter: "",
  gift: "",
  q: "",
};

const PAGE_SIZE = 20;

function buildQuery(filters: Filters, page: number): string {
  const params = new URLSearchParams();
  if (filters.status !== "all") params.set("status", filters.status);
  if (filters.device !== "all") params.set("device", filters.device);
  if (filters.range !== "all") params.set("range", filters.range);
  if (filters.chapter) params.set("chapter", filters.chapter);
  if (filters.gift) params.set("gift", filters.gift);
  if (filters.q.trim()) params.set("q", filters.q.trim());
  params.set("page", String(page));
  return params.toString();
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl border border-silver/15 bg-deep-purple/40 p-3">
      <p className="font-display text-xl text-ivory sm:text-2xl">{value}</p>
      <p className="mt-0.5 font-sans text-[11px] text-silver/60 sm:text-xs">{label}</p>
    </div>
  );
}

export function AuditDashboard() {
  const reduceMotion = useReducedMotion();
  const isMobile = useIsMobile();

  const [stats, setStats] = useState<Stats | null>(null);
  const [rows, setRows] = useState<SessionRow[] | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [searchInput, setSearchInput] = useState("");
  const [loadError, setLoadError] = useState(false);
  const [filtersSheetOpen, setFiltersSheetOpen] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [confirmDeleteAllOpen, setConfirmDeleteAllOpen] = useState(false);
  const [deleteAllPhrase, setDeleteAllPhrase] = useState("");
  const [deleteAllError, setDeleteAllError] = useState<string | null>(null);
  const [deleteAllPending, setDeleteAllPending] = useState(false);
  const [retentionDays, setRetentionDays] = useState<number | null>(null);
  const [retentionSaving, setRetentionSaving] = useState(false);
  const searchDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    fetch("/api/admin/audit/stats")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => data && setStats(data))
      .catch(() => {});
    fetch("/api/admin/audit/retention")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => data && setRetentionDays(data.retentionDays))
      .catch(() => {});
  }, []);

  const loadSessions = useCallback((currentFilters: Filters, currentPage: number) => {
    setRows(null);
    setLoadError(false);
    fetch(`/api/admin/audit/sessions?${buildQuery(currentFilters, currentPage)}`)
      .then((res) => {
        if (!res.ok) throw new Error("failed");
        return res.json();
      })
      .then((data) => {
        setRows(data.rows);
        setTotal(data.total);
      })
      .catch(() => {
        setRows([]);
        setLoadError(true);
      });
  }, []);

  useEffect(() => {
    loadSessions(filters, page);
  }, [filters, page, loadSessions]);

  function updateFilter<K extends keyof Filters>(key: K, value: Filters[K]) {
    setPage(1);
    setSelected(new Set());
    setFilters((prev) => ({ ...prev, [key]: value }));
  }

  function handleSearchChange(value: string) {
    setSearchInput(value);
    if (searchDebounce.current) clearTimeout(searchDebounce.current);
    searchDebounce.current = setTimeout(() => updateFilter("q", value), 400);
  }

  function toggleSelected(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleBulkDelete() {
    if (selected.size === 0 || bulkDeleting) return;
    setBulkDeleting(true);
    try {
      const res = await fetch("/api/admin/audit/sessions/bulk-delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionIds: Array.from(selected) }),
      });
      if (res.ok) {
        setSelected(new Set());
        loadSessions(filters, page);
      }
    } finally {
      setBulkDeleting(false);
    }
  }

  async function handleDeleteAll() {
    if (deleteAllPending) return;
    setDeleteAllPending(true);
    setDeleteAllError(null);
    try {
      const res = await fetch("/api/admin/audit/sessions/delete-all", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: deleteAllPhrase }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        setDeleteAllError(body?.error ?? "Não foi possível excluir.");
        return;
      }
      setConfirmDeleteAllOpen(false);
      setDeleteAllPhrase("");
      setSelected(new Set());
      loadSessions(filters, 1);
      setPage(1);
      fetch("/api/admin/audit/stats")
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => data && setStats(data))
        .catch(() => {});
    } finally {
      setDeleteAllPending(false);
    }
  }

  async function handleRetentionChange(value: string) {
    const days = value === "indefinite" ? null : Number(value);
    setRetentionSaving(true);
    try {
      const res = await fetch("/api/admin/audit/retention", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ retentionDays: days }),
      });
      if (res.ok) setRetentionDays(days);
    } finally {
      setRetentionSaving(false);
    }
  }

  async function handleLock() {
    await fetch("/api/admin/audit/lock", { method: "POST" }).catch(() => {});
    window.location.reload();
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const filterControls = (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <label className="font-sans text-xs text-silver">Status</label>
        <select
          value={filters.status}
          onChange={(e) => updateFilter("status", e.target.value)}
          className="rounded-lg border border-silver/20 bg-night px-3 py-2 text-sm text-ivory focus:border-lilac focus:outline-none"
        >
          <option value="all">Todas</option>
          <option value="ativa">Ativas</option>
          <option value="encerrada">Encerradas</option>
          <option value="abandonada">Abandonadas</option>
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label className="font-sans text-xs text-silver">Período</label>
        <select
          value={filters.range}
          onChange={(e) => updateFilter("range", e.target.value)}
          className="rounded-lg border border-silver/20 bg-night px-3 py-2 text-sm text-ivory focus:border-lilac focus:outline-none"
        >
          <option value="all">Todo o período</option>
          <option value="today">Hoje</option>
          <option value="24h">Últimas 24h</option>
          <option value="7d">Últimos 7 dias</option>
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label className="font-sans text-xs text-silver">Dispositivo</label>
        <select
          value={filters.device}
          onChange={(e) => updateFilter("device", e.target.value)}
          className="rounded-lg border border-silver/20 bg-night px-3 py-2 text-sm text-ivory focus:border-lilac focus:outline-none"
        >
          <option value="all">Todos</option>
          <option value="mobile">Celular</option>
          <option value="tablet">Tablet</option>
          <option value="desktop">Desktop</option>
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label className="font-sans text-xs text-silver">Capítulo</label>
        <select
          value={filters.chapter}
          onChange={(e) => updateFilter("chapter", e.target.value)}
          className="rounded-lg border border-silver/20 bg-night px-3 py-2 text-sm text-ivory focus:border-lilac focus:outline-none"
        >
          <option value="">Todos</option>
          {[1, 2, 3, 4, 5].map((n) => (
            <option key={n} value={n}>
              Capítulo {n}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label className="font-sans text-xs text-silver">Presente</label>
        <select
          value={filters.gift}
          onChange={(e) => updateFilter("gift", e.target.value)}
          className="rounded-lg border border-silver/20 bg-night px-3 py-2 text-sm text-ivory focus:border-lilac focus:outline-none"
        >
          <option value="">Todos</option>
          {[1, 2, 3, 4, 5].map((n) => (
            <option key={n} value={n}>
              Presente {n}
            </option>
          ))}
        </select>
      </div>
      {(filters.status !== "all" ||
        filters.device !== "all" ||
        filters.range !== "all" ||
        filters.chapter ||
        filters.gift) && (
        <button
          type="button"
          onClick={() => {
            setFilters(DEFAULT_FILTERS);
            setSearchInput("");
            setPage(1);
          }}
          className="self-start font-sans text-xs text-silver/60 underline hover:text-lilac"
        >
          Limpar filtros
        </button>
      )}
    </div>
  );

  return (
    <div className="flex max-w-5xl flex-col gap-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl text-ivory">Sessões</h1>
          <p className="mt-1 font-sans text-sm text-silver/60">
            Central de auditoria da experiência — cada acesso, capítulo, resposta e tentativa.
          </p>
        </div>
        <button
          type="button"
          onClick={handleLock}
          className="rounded-full border border-silver/20 px-4 py-1.5 font-sans text-xs text-silver/60 transition duration-150 hover:border-rose/40 hover:text-rose active:scale-95"
        >
          Encerrar acesso
        </button>
      </div>

      {/* DASHBOARD */}
      {stats ? (
        <motion.section
          initial={reduceMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.35 }}
          className="grid grid-cols-2 gap-2 sm:grid-cols-4"
        >
          <StatCard label="Sessões totais" value={stats.totalSessions} />
          <StatCard label="Sessões ativas" value={stats.activeSessions} />
          <StatCard label="Visitantes únicos" value={stats.uniqueVisitors} />
          <StatCard label="Tempo médio" value={formatDurationShort(stats.averageDurationMs)} />
          <StatCard label="Presentes desbloqueados" value={stats.giftsUnlocked} />
          <StatCard label="Tentativas de código" value={stats.codeAttempts} />
          <StatCard label="Taxa de conclusão" value={`${stats.completionRatePercent}%`} />
          <StatCard
            label="Capítulo mais alcançado"
            value={stats.topChapters[0] ? `Cap. ${stats.topChapters[0].chapter}` : "—"}
          />
        </motion.section>
      ) : (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-16 animate-pulse rounded-xl bg-deep-purple/30" />
          ))}
        </div>
      )}

      {/* BUSCA + FILTROS */}
      <section className="flex flex-col gap-3">
        <div className="flex gap-2">
          <input
            type="text"
            value={searchInput}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="🔎 Buscar por sessão, visitante, IP ou dispositivo"
            className="flex-1 rounded-lg border border-silver/20 bg-night px-3 py-2 text-sm text-ivory placeholder:text-silver/40 focus:border-lilac focus:outline-none"
          />
          {isMobile ? (
            <button
              type="button"
              onClick={() => setFiltersSheetOpen(true)}
              className="shrink-0 rounded-lg border border-silver/20 px-4 py-2 font-sans text-sm text-ivory transition duration-150 hover:border-lilac active:scale-95"
            >
              Filtros
            </button>
          ) : null}
        </div>

        {!isMobile && (
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-silver/15 bg-deep-purple/30 p-4 sm:grid-cols-3 lg:grid-cols-5">
            {filterControls}
          </div>
        )}
      </section>

      {/* AÇÕES EM MASSA */}
      {selected.size > 0 && (
        <div className="flex items-center justify-between rounded-xl border border-lilac/30 bg-lilac/10 px-4 py-2.5">
          <span className="font-sans text-sm text-ivory">{selected.size} selecionada(s)</span>
          <button
            type="button"
            onClick={handleBulkDelete}
            disabled={bulkDeleting}
            className="rounded-full bg-rose px-4 py-1.5 font-sans text-xs text-night transition duration-150 active:scale-95 disabled:opacity-50"
          >
            {bulkDeleting ? "Excluindo..." : "Excluir selecionadas"}
          </button>
        </div>
      )}

      {/* LISTA */}
      <section>
        {rows === null && !loadError && (
          <div className="flex flex-col gap-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-24 animate-pulse rounded-xl bg-deep-purple/30 sm:h-14" />
            ))}
          </div>
        )}

        {loadError && (
          <p className="rounded-xl border border-rose/30 bg-rose/5 px-4 py-6 text-center font-sans text-sm text-rose">
            Não foi possível carregar as sessões. Tente novamente.
          </p>
        )}

        {rows && rows.length === 0 && !loadError && (
          <p className="rounded-xl border border-silver/15 bg-deep-purple/20 px-4 py-10 text-center font-sans text-sm text-silver/60">
            Nenhuma sessão encontrada para os filtros selecionados.
          </p>
        )}

        {rows && rows.length > 0 && (
          <>
            {/* Mobile: cards */}
            <div className="flex flex-col gap-3 sm:hidden">
              {rows.map((row) => (
                <SessionCard
                  key={row.sessionId}
                  row={row}
                  selected={selected.has(row.sessionId)}
                  onToggle={() => toggleSelected(row.sessionId)}
                />
              ))}
            </div>

            {/* Desktop: tabela */}
            <div className="hidden overflow-hidden rounded-xl border border-silver/15 sm:block">
              <table className="w-full text-left font-sans text-sm">
                <thead className="bg-deep-purple/50 text-xs uppercase text-silver/60">
                  <tr>
                    <th className="w-8 px-3 py-2"> </th>
                    <th className="px-3 py-2">Visitante</th>
                    <th className="px-3 py-2">Data</th>
                    <th className="px-3 py-2">Duração</th>
                    <th className="px-3 py-2">Dispositivo</th>
                    <th className="px-3 py-2">Progresso</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2"> </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-silver/10">
                  {rows.map((row) => (
                    <tr key={row.sessionId} className="text-ivory">
                      <td className="px-3 py-2">
                        <input
                          type="checkbox"
                          checked={selected.has(row.sessionId)}
                          onChange={() => toggleSelected(row.sessionId)}
                          className="h-4 w-4 accent-[var(--color-lilac)]"
                        />
                      </td>
                      <td className="px-3 py-2 font-mono text-xs">VIS-{shortId(row.visitorId)}</td>
                      <td className="px-3 py-2 text-xs text-silver/70">
                        {formatDateTime(row.createdAt)}
                      </td>
                      <td className="px-3 py-2 text-xs text-silver/70">
                        {formatDurationShort(row.durationMs)}
                      </td>
                      <td className="px-3 py-2 text-xs">
                        {DEVICE_ICON[row.deviceType]} {row.browser ?? "—"} · {row.os ?? "—"}
                      </td>
                      <td className="px-3 py-2 text-xs">
                        Cap. {row.currentChapter} · {row.unlockedGiftsCount}/5 presentes
                      </td>
                      <td className="px-3 py-2">
                        <span className="inline-flex items-center gap-1.5 text-xs">
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT_CLASS[row.status]}`}
                          />
                          {STATUS_LABEL[row.status]}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-right">
                        <Link
                          href={`/admin/sessoes/${row.sessionId}`}
                          className="font-sans text-xs text-lilac hover:underline"
                        >
                          Ver detalhes
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* PAGINAÇÃO */}
            {totalPages > 1 && (
              <div className="mt-4 flex items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-full border border-silver/20 px-4 py-1.5 font-sans text-xs text-ivory transition duration-150 hover:border-lilac disabled:opacity-30"
                >
                  Anterior
                </button>
                <span className="font-sans text-xs text-silver/60">
                  {page} de {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="rounded-full border border-silver/20 px-4 py-1.5 font-sans text-xs text-ivory transition duration-150 hover:border-lilac disabled:opacity-30"
                >
                  Próxima
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {/* EXPORTAÇÃO */}
      <section className="flex flex-wrap items-center gap-3 rounded-xl border border-silver/15 bg-deep-purple/30 p-4">
        <span className="font-sans text-sm text-ivory">Exportar sessões</span>
        <a
          href={`/api/admin/audit/export?format=csv&${buildQuery(filters, 1)}`}
          className="rounded-full border border-silver/25 px-4 py-1.5 font-sans text-xs text-ivory transition duration-150 hover:border-lilac active:scale-95"
        >
          CSV
        </a>
        <a
          href={`/api/admin/audit/export?format=json&${buildQuery(filters, 1)}`}
          className="rounded-full border border-silver/25 px-4 py-1.5 font-sans text-xs text-ivory transition duration-150 hover:border-lilac active:scale-95"
        >
          JSON
        </a>
        <span className="font-sans text-xs text-silver/50">(usa os filtros atuais)</span>
      </section>

      {/* RETENÇÃO + ZONA DE PERIGO */}
      <section className="flex flex-col gap-4 rounded-xl border border-rose/20 bg-rose/5 p-4">
        <div>
          <h2 className="font-display text-lg text-ivory">Retenção e privacidade</h2>
          <p className="mt-1 font-sans text-xs text-silver/60">
            Por quanto tempo manter os dados técnicos de sessões (dispositivo, timeline). Não afeta
            capítulos, respostas ou presentes de ninguém.
          </p>
        </div>
        <select
          value={retentionDays === null ? "indefinite" : String(retentionDays)}
          onChange={(e) => handleRetentionChange(e.target.value)}
          disabled={retentionSaving}
          className="w-fit rounded-lg border border-silver/20 bg-night px-3 py-2 font-sans text-sm text-ivory focus:border-lilac focus:outline-none"
        >
          <option value="indefinite">Manter indefinidamente</option>
          <option value="7">7 dias</option>
          <option value="30">30 dias</option>
          <option value="90">90 dias</option>
          <option value="180">180 dias</option>
        </select>

        <div className="border-t border-rose/20 pt-4">
          <button
            type="button"
            onClick={() => setConfirmDeleteAllOpen(true)}
            className="rounded-full border border-rose/40 px-4 py-1.5 font-sans text-xs text-rose transition duration-150 hover:bg-rose/10 active:scale-95"
          >
            Excluir todos os registros
          </button>
        </div>
      </section>

      {/* MODAL FILTROS (mobile) */}
      <Modal open={filtersSheetOpen} onClose={() => setFiltersSheetOpen(false)} title="Filtros">
        {filterControls}
        <button
          type="button"
          onClick={() => setFiltersSheetOpen(false)}
          className="mt-6 w-full rounded-full bg-lilac px-6 py-2.5 font-sans text-sm text-night transition duration-150 active:scale-95"
        >
          Aplicar
        </button>
      </Modal>

      {/* MODAL EXCLUIR TUDO */}
      <Modal
        open={confirmDeleteAllOpen}
        onClose={() => {
          setConfirmDeleteAllOpen(false);
          setDeleteAllPhrase("");
          setDeleteAllError(null);
        }}
        title="Excluir todos os registros?"
        description='Isso apaga permanentemente os dados técnicos e a timeline de TODAS as sessões. Não afeta o progresso real de ninguém (capítulos, respostas, presentes). Para confirmar, digite exatamente: EXCLUIR TODAS AS SESSÕES'
      >
        <div className="flex flex-col gap-3">
          <input
            type="text"
            value={deleteAllPhrase}
            onChange={(e) => setDeleteAllPhrase(e.target.value)}
            placeholder="EXCLUIR TODAS AS SESSÕES"
            className="w-full rounded-lg border border-silver/20 bg-night px-3 py-2 text-sm text-ivory focus:border-rose focus:outline-none"
          />
          {deleteAllError && <p className="font-sans text-xs text-rose">{deleteAllError}</p>}
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setConfirmDeleteAllOpen(false)}
              className="rounded-full border border-silver/30 px-5 py-2 font-sans text-sm text-ivory transition duration-150 hover:border-lilac active:scale-95"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleDeleteAll}
              disabled={deleteAllPending || deleteAllPhrase !== "EXCLUIR TODAS AS SESSÕES"}
              className="rounded-full bg-rose px-5 py-2 font-sans text-sm text-night transition duration-150 active:scale-95 disabled:opacity-40"
            >
              {deleteAllPending ? "Excluindo..." : "Excluir tudo"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function SessionCard({
  row,
  selected,
  onToggle,
}: {
  row: SessionRow;
  selected: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="rounded-xl border border-silver/15 bg-deep-purple/40 p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={selected}
            onChange={onToggle}
            className="h-4 w-4 accent-[var(--color-lilac)]"
          />
          <span className="font-mono text-xs text-silver/70">VIS-{shortId(row.visitorId)}</span>
        </div>
        <span className="inline-flex items-center gap-1.5 font-sans text-[11px] text-silver/70">
          <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT_CLASS[row.status]}`} />
          {STATUS_LABEL[row.status]}
        </span>
      </div>

      <p className="mt-2 font-sans text-xs text-silver/60">{formatDateTime(row.createdAt)}</p>
      <p className="mt-1 font-sans text-sm text-ivory">
        {DEVICE_ICON[row.deviceType]} {row.browser ?? "Navegador desconhecido"}
        {row.os ? ` / ${row.os}` : ""}
      </p>

      <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
        <div>
          <p className="text-silver/50">Progresso</p>
          <p className="text-ivory">Capítulo {row.currentChapter} de 5</p>
        </div>
        <div>
          <p className="text-silver/50">Presentes</p>
          <p className="text-ivory">{row.unlockedGiftsCount} desbloqueados</p>
        </div>
        <div>
          <p className="text-silver/50">Duração</p>
          <p className="text-ivory">{formatDurationShort(row.durationMs)}</p>
        </div>
        <div>
          <p className="text-silver/50">IP</p>
          <p className="truncate text-ivory">{row.ip ?? "Não disponível"}</p>
        </div>
      </div>

      <Link
        href={`/admin/sessoes/${row.sessionId}`}
        className="mt-3 block w-full rounded-full border border-lilac/40 py-2 text-center font-sans text-xs text-lilac transition duration-150 active:scale-95"
      >
        VER DETALHES
      </Link>
    </div>
  );
}
