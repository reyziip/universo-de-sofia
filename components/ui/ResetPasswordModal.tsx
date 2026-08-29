"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { fetchWithTimeout } from "@/lib/utils/fetchWithTimeout";
import { clearAllChapterCaches } from "@/lib/progress/chapterCache";
import { resetPieceOrder } from "@/lib/progress/pieceOrder";
import { TOTAL_PIECES } from "@/components/puzzle/PuzzleGrid";
import { grantEarlyAccess, revokeEarlyAccess } from "@/lib/content/countdown";
import { useIsMobile } from "@/lib/hooks/useIsMobile";

type ResetPasswordModalProps = {
  open: boolean;
  onClose: () => void;
};

type ResetMode = "restart" | "chapter" | "admin" | "unlock";

// Espelha o número de capítulos em lib/content/server-only/quiz-content.ts.
const TOTAL_CHAPTERS = 5;
const CHAPTER_OPTIONS = Array.from({ length: TOTAL_CHAPTERS }, (_, i) => i + 1);

const TABS: { mode: ResetMode; label: string }[] = [
  { mode: "restart", label: "Recomeçar" },
  { mode: "chapter", label: "Capítulo" },
  { mode: "admin", label: "Admin" },
  { mode: "unlock", label: "Liberar" },
];

export function ResetPasswordModal({ open, onClose }: ResetPasswordModalProps) {
  const reduceMotion = useReducedMotion();
  const isMobile = useIsMobile();
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [mode, setMode] = useState<ResetMode>("restart");
  const [selectedChapter, setSelectedChapter] = useState<number | null>(null);
  const [resetting, setResetting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setPassword("");
      setShowPassword(false);
      setMode("restart");
      setSelectedChapter(null);
      setError(null);
    }
  }

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    document.addEventListener("keydown", handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  const canConfirm =
    !resetting && password.trim().length > 0 && (mode !== "chapter" || selectedChapter !== null);

  async function handleConfirm() {
    if (!canConfirm) return;
    setResetting(true);
    setError(null);

    // Teclados de celular (autocorreção, digitação por gesto) costumam
    // acrescentar um espaço invisível antes/depois do que foi digitado —
    // sem isso, a senha comparava diferente e dava "incorreta" mesmo
    // digitada certo. O mesmo já era feito em CodeInput para os códigos
    // dos capítulos/presentes.
    const trimmedPassword = password.trim();

    if (mode === "unlock") {
      try {
        const res = await fetchWithTimeout("/api/access/unlock", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password: trimmedPassword }),
        });

        if (!res.ok) {
          setResetting(false);
          setError("Senha incorreta.");
          return;
        }

        grantEarlyAccess();
        window.location.href = "/";
      } catch {
        setResetting(false);
        setError("Sua conexão parece instável. Tente novamente.");
      }
      return;
    }

    if (mode === "admin") {
      try {
        const res = await fetchWithTimeout("/api/admin/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password: trimmedPassword }),
        });

        if (!res.ok) {
          setResetting(false);
          setError("Senha incorreta.");
          return;
        }

        window.location.href = "/admin";
      } catch {
        setResetting(false);
        setError("Sua conexão parece instável. Tente novamente.");
      }
      return;
    }

    try {
      const res = await fetchWithTimeout("/api/session/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          mode === "chapter"
            ? { password: trimmedPassword, chapter: selectedChapter }
            : { password: trimmedPassword }
        ),
      });

      if (!res.ok) {
        setResetting(false);
        const body = await res.json().catch(() => null);
        setError(body?.error ?? "Senha incorreta.");
        return;
      }

      clearAllChapterCaches();
      resetPieceOrder(TOTAL_PIECES);
      if (mode === "restart") revokeEarlyAccess();
      window.location.href = mode === "chapter" ? `/capitulo/${selectedChapter}` : "/";
    } catch {
      setResetting(false);
      setError("Sua conexão parece instável. Tente novamente.");
    }
  }

  const title =
    mode === "chapter"
      ? "Ir para um capítulo"
      : mode === "admin"
        ? "Painel admin"
        : mode === "unlock"
          ? "Liberar o site"
          : "Recomeçar do início";

  const description =
    mode === "chapter"
      ? "Isso vai apagar o progresso atual e levar direto para o capítulo escolhido. Digite a senha para confirmar."
      : mode === "admin"
        ? "Área reservada para alterar o conteúdo do site. Digite a senha do painel para entrar."
        : mode === "unlock"
          ? 'Libera o botão "Começar" antes do grande dia chegar. Digite a senha para confirmar.'
          : "Isso vai apagar todo o progresso. Digite a senha para confirmar.";

  const confirmLabel = resetting
    ? "Confirmando..."
    : mode === "chapter"
      ? `Ir para o Capítulo ${selectedChapter ?? ""}`
      : mode === "admin"
        ? "Entrar no painel"
        : mode === "unlock"
          ? "Liberar acesso"
          : "Confirmar";

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className={`fixed inset-0 z-[120] flex items-center justify-center bg-night/70 px-6 ${
            isMobile ? "" : "backdrop-blur-sm"
          }`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.2 }}
          onClick={() => !resetting && onClose()}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: reduceMotion ? 0 : 0.25 }}
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-silver/20 bg-deep-purple/95 p-6 shadow-2xl"
          >
            <h2 className="font-display text-xl text-ivory mb-2">{title}</h2>
            <p className="font-sans text-sm text-silver mb-4">{description}</p>

            <div className="flex gap-1 rounded-xl border border-silver/10 bg-night/50 p-1">
              {TABS.map((tab) => (
                <button
                  key={tab.mode}
                  type="button"
                  onClick={() => setMode(tab.mode)}
                  disabled={resetting}
                  className={`flex-1 rounded-lg px-2 py-2 font-sans text-[11px] tracking-wide transition duration-150 active:scale-95 disabled:opacity-40 disabled:active:scale-100 ${
                    mode === tab.mode
                      ? "bg-lilac/15 text-lilac"
                      : "text-silver hover:text-ivory"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <AnimatePresence initial={false}>
              {mode === "chapter" && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: reduceMotion ? 0 : 0.25, ease: "easeOut" }}
                  className="overflow-hidden"
                >
                  <div className="flex flex-wrap gap-2 pt-4">
                    {CHAPTER_OPTIONS.map((chapter) => (
                      <button
                        key={chapter}
                        type="button"
                        onClick={() => setSelectedChapter(chapter)}
                        disabled={resetting}
                        className={`flex h-11 w-11 items-center justify-center rounded-xl border font-sans text-sm transition duration-150 active:scale-90 disabled:opacity-40 disabled:active:scale-100 ${
                          selectedChapter === chapter
                            ? "border-lilac bg-lilac/10 text-lilac"
                            : "border-silver/20 text-ivory hover:border-periwinkle/60"
                        }`}
                      >
                        {chapter}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="relative mt-4">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoFocus
                autoComplete="off"
                placeholder="Senha"
                disabled={resetting}
                onKeyDown={(event) => {
                  if (event.key === "Enter") handleConfirm();
                }}
                className="w-full rounded-xl border border-silver/20 bg-night px-4 py-3 pr-24 font-sans text-ivory placeholder:text-silver/40 focus:border-lilac focus:outline-none disabled:opacity-60"
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="absolute right-3 top-1/2 -translate-y-1/2 font-sans text-xs tracking-wide text-periwinkle transition duration-150 hover:text-lilac active:scale-90"
              >
                {showPassword ? "Ocultar" : "Mostrar"}
              </button>
            </div>

            {error && <p className="font-sans text-sm text-rose mt-3">{error}</p>}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                disabled={resetting}
                className="rounded-full border border-silver/30 px-5 py-2.5 font-sans text-sm text-ivory transition duration-150 hover:border-lilac active:scale-95 disabled:opacity-40 disabled:active:scale-100"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={!canConfirm}
                className="rounded-full bg-lilac px-5 py-2.5 font-sans text-sm text-night transition duration-150 hover:bg-periwinkle active:scale-95 disabled:opacity-40 disabled:active:scale-100"
              >
                {confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
