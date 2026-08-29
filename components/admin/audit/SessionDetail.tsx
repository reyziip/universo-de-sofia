"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { useSSE } from "@/lib/hooks/useSSE";
import {
  shortId,
  formatDurationShort,
  formatDateTime,
  formatTime,
  formatClock,
  STATUS_LABEL,
  STATUS_DOT_CLASS,
  DEVICE_ICON,
} from "@/lib/admin/audit/format";
import { EVENT_TYPES } from "@/lib/tracking/eventTypes";
import { Modal } from "@/components/admin/Modal";

type Detail = {
  found: boolean;
  summary?: {
    sessionId: string;
    visitorId: string;
    createdAt: string;
    lastEventAt: string;
    durationMs: number;
    status: "ativa" | "encerrada" | "abandonada";
    progressPercent: number;
    entryPath: string | null;
  };
  device?: {
    ip: string | null;
    userAgent: string | null;
    deviceType: string;
    os: string | null;
    browser: string | null;
    screenWidth: number | null;
    screenHeight: number | null;
    language: string | null;
    timezone: string | null;
  };
  progress?: {
    currentChapter: number;
    unlockedPiecesCount: number;
    unlockedGiftsCount: number;
    finalPhotoUnlocked: boolean;
    finalLetterUnlocked: boolean;
    nasaSelected: boolean;
    chapters: {
      chapter: number;
      enteredAt: string | null;
      completedAt: string | null;
      durationMs: number | null;
      completed: boolean;
    }[];
  };
  quiz?: {
    answers: {
      questionId: string;
      orderIndex: number;
      selectedLabel: string | null;
      isCorrect: boolean;
      attemptedAt: string;
      chapterOrderIndex: number | null;
    }[];
    correctCount: number;
    totalAnswered: number;
  };
  gifts?: {
    giftNumber: number;
    responsiblePerson: string | null;
    unlocked: boolean;
    attempts: number;
    firstAttemptAt: string | null;
    lastAttemptAt: string | null;
    unlockedAt: string | null;
  }[];
  timeline?: {
    id: string;
    type: string;
    label: string;
    createdAt: string;
    chapterOrderIndex: number | null;
    giftNumber: number | null;
    metadata: Record<string, unknown>;
  }[];
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-xl border border-silver/15 bg-deep-purple/40 p-4">
      <h2 className="font-display text-lg text-ivory">{title}</h2>
      {children}
    </section>
  );
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="font-sans text-[11px] text-silver/50">{label}</p>
      <p className="font-sans text-sm text-ivory">{value}</p>
    </div>
  );
}

export function SessionDetail({ sessionId }: { sessionId: string }) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Ao vivo: mesmo payload que a rota REST já devolvia, só que empurrado
  // pelo servidor a cada poucos segundos (ver lib/admin/audit/sse.ts) —
  // a timeline, o capítulo atual e as tentativas de código crescem
  // sozinhos nesta tela sem precisar recarregar.
  const { data: detail, error } = useSSE<Detail>(
    `/api/admin/audit/sessions/${sessionId}/stream`
  );

  async function handleDelete() {
    if (deleting) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/audit/sessions/${sessionId}`, { method: "DELETE" });
      if (res.ok) {
        router.push("/admin/sessoes");
        return;
      }
    } finally {
      setDeleting(false);
    }
  }

  if (error) {
    return (
      <p className="rounded-xl border border-rose/30 bg-rose/5 px-4 py-6 text-center font-sans text-sm text-rose">
        Não foi possível carregar esta sessão. Tente novamente.
      </p>
    );
  }

  if (!detail) {
    return (
      <div className="flex flex-col gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-24 animate-pulse rounded-xl bg-deep-purple/30" />
        ))}
      </div>
    );
  }

  if (!detail.found || !detail.summary || !detail.device || !detail.progress) {
    return (
      <div className="flex flex-col items-center gap-4 py-12 text-center">
        <p className="font-sans text-sm text-silver/60">Sessão não encontrada.</p>
        <Link href="/admin/sessoes" className="font-sans text-sm text-lilac hover:underline">
          ← Voltar para Sessões
        </Link>
      </div>
    );
  }

  const { summary, device, progress, quiz, gifts, timeline } = detail;

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.35 }}
      className="flex max-w-3xl flex-col gap-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/admin/sessoes" className="font-sans text-sm text-silver/60 hover:text-lilac">
            ← Voltar
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-lilac/30 px-2 py-0.5 font-sans text-[11px] text-lilac">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-lilac" />
            Ao vivo
          </span>
        </div>
        <button
          type="button"
          onClick={() => setConfirmDeleteOpen(true)}
          className="rounded-full border border-rose/40 px-4 py-1.5 font-sans text-xs text-rose transition duration-150 hover:bg-rose/10 active:scale-95"
        >
          Excluir sessão
        </button>
      </div>

      {/* RESUMO */}
      <Section title="Resumo da sessão">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <Field label="Session ID" value={`SES-${shortId(summary.sessionId)}`} />
          <Field label="Visitor ID" value={`VIS-${shortId(summary.visitorId)}`} />
          <Field label="Entrada" value={formatDateTime(summary.createdAt)} />
          <Field label="Última atividade" value={formatDateTime(summary.lastEventAt)} />
          <Field label="Duração" value={formatDurationShort(summary.durationMs)} />
          <Field
            label="Status"
            value={
              <span className="inline-flex items-center gap-1.5">
                <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT_CLASS[summary.status]}`} />
                {STATUS_LABEL[summary.status]}
              </span>
            }
          />
          <Field label="Progresso geral" value={`${summary.progressPercent}%`} />
          <Field label="Entrou por" value={summary.entryPath ?? "—"} />
        </div>
      </Section>

      {/* DISPOSITIVO */}
      <Section title="Informações do dispositivo">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <Field
            label="Dispositivo"
            value={`${DEVICE_ICON[device.deviceType]} ${device.deviceType}`}
          />
          <Field label="Sistema operacional" value={device.os ?? "—"} />
          <Field label="Navegador" value={device.browser ?? "—"} />
          <Field
            label="Resolução"
            value={
              device.screenWidth && device.screenHeight
                ? `${device.screenWidth} × ${device.screenHeight}`
                : "—"
            }
          />
          <Field label="Idioma" value={device.language ?? "—"} />
          <Field label="Timezone" value={device.timezone ?? "—"} />
          <Field label="IP" value={device.ip ?? "Não disponível"} />
        </div>
      </Section>

      {/* PROGRESSO */}
      <Section title="Progresso">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Field label="Capítulo atual" value={`${progress.currentChapter} de 5`} />
          <Field label="Peças reveladas" value={`${progress.unlockedPiecesCount} de 20`} />
          <Field label="Presentes" value={`${progress.unlockedGiftsCount} de 5`} />
          <Field label="Carta final" value={progress.finalLetterUnlocked ? "✓ desbloqueada" : "—"} />
        </div>

        {progress.chapters.length > 0 && (
          <div className="mt-2 flex flex-col gap-2">
            {progress.chapters.map((chapter) => (
              <div
                key={chapter.chapter}
                className="flex items-center justify-between rounded-lg border border-silver/10 bg-night/40 px-3 py-2 font-sans text-xs"
              >
                <span className="text-ivory">
                  Capítulo {chapter.chapter} {chapter.completed ? "✓ concluído" : "✗ em andamento"}
                </span>
                <span className="text-silver/60">
                  {chapter.durationMs ? formatDurationShort(chapter.durationMs) : "—"}
                </span>
              </div>
            ))}
          </div>
        )}
      </Section>

      {/* QUIZ */}
      {quiz && quiz.totalAnswered > 0 && (
        <Section title="Quiz">
          <p className="font-sans text-xs text-silver/60">
            {quiz.correctCount} de {quiz.totalAnswered} respostas corretas
          </p>
          <div className="flex flex-col gap-1.5">
            {quiz.answers.map((answer, index) => (
              <div
                key={answer.questionId}
                className="flex items-center justify-between rounded-lg border border-silver/10 bg-night/40 px-3 py-2 font-sans text-xs"
              >
                <span className="text-ivory">
                  Pergunta {String(index + 1).padStart(2, "0")}
                  {answer.selectedLabel ? ` → ${answer.selectedLabel}` : ""}
                </span>
                <span className={answer.isCorrect ? "text-lilac" : "text-rose"}>
                  {answer.isCorrect ? "✓ Correta" : "✗ Incorreta"}
                </span>
              </div>
            ))}
          </div>
        </Section>
      )}

      {/* PRESENTES */}
      {gifts && gifts.length > 0 && (
        <Section title="Códigos e presentes">
          <div className="flex flex-col gap-2">
            {gifts.map((gift) => (
              <div
                key={gift.giftNumber}
                className="rounded-lg border border-silver/10 bg-night/40 p-3 font-sans text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="text-ivory">Presente {gift.giftNumber}</span>
                  <span className={gift.unlocked ? "text-lilac" : "text-silver/60"}>
                    {gift.unlocked ? "✓ Desbloqueado" : "Não desbloqueado"}
                  </span>
                </div>
                <div className="mt-1.5 grid grid-cols-3 gap-2 text-silver/60">
                  <span>Tentativas: {gift.attempts}</span>
                  <span>1ª: {formatTime(gift.firstAttemptAt)}</span>
                  <span>Última: {formatTime(gift.lastAttemptAt)}</span>
                </div>
              </div>
            ))}
          </div>
        </Section>
      )}

      {/* TIMELINE */}
      {timeline && timeline.length > 0 && (
        <Section title="Timeline">
          <div className="flex flex-col gap-3 border-l border-silver/15 pl-4">
            {timeline.map((event) => {
              const isCodeAttempt =
                event.type === EVENT_TYPES.PRESENT_CODE_ATTEMPT ||
                event.type === EVENT_TYPES.LETTER_CODE_ATTEMPT;
              const isCorrect = event.metadata?.correct === true;

              return (
                <div key={event.id} className="relative">
                  <span className="absolute -left-[21px] top-1 h-2 w-2 rounded-full bg-lilac" />
                  <p className="font-mono text-[11px] text-silver/50">
                    {formatClock(event.createdAt, summary.createdAt)}
                  </p>
                  <p className="font-sans text-sm text-ivory">
                    {event.label}
                    {isCodeAttempt && (
                      <span className={isCorrect ? "text-lilac" : "text-rose"}>
                        {" "}
                        {isCorrect ? "✓ acertou" : "✗ errou"}
                      </span>
                    )}
                  </p>
                </div>
              );
            })}
          </div>
        </Section>
      )}

      <Modal
        open={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        title="Excluir esta sessão?"
        description="Remove os dados técnicos e a timeline desta sessão do painel. Não afeta o progresso real da experiência (capítulos, respostas, presentes)."
      >
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => setConfirmDeleteOpen(false)}
            className="rounded-full border border-silver/30 px-5 py-2 font-sans text-sm text-ivory transition duration-150 hover:border-lilac active:scale-95"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="rounded-full bg-rose px-5 py-2 font-sans text-sm text-night transition duration-150 active:scale-95 disabled:opacity-50"
          >
            {deleting ? "Excluindo..." : "Excluir"}
          </button>
        </div>
      </Modal>
    </motion.div>
  );
}
