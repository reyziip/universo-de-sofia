"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { closing } from "@/lib/content/copy";
import { ConstellationHeart } from "@/components/closing/ConstellationHeart";
import { FinalWords } from "@/components/closing/FinalWords";
import { fetchSessionSnapshot } from "@/lib/utils/fetchSessionSnapshot";

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string; canRetry: boolean }
  | { status: "ready" };
type Stage = "letter" | "constellation" | "final";

const NOT_UNLOCKED_MESSAGE = "Esta página ainda não foi desbloqueada.";
const CONNECTION_MESSAGE = "Sua conexão parece instável. Tente novamente.";

export default function ClosingPage() {
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [stage, setStage] = useState<Stage>("letter");
  const [retryToken, setRetryToken] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const res = await fetchSessionSnapshot();
        if (cancelled) return;

        if (!res.ok) {
          setState({ status: "error", message: NOT_UNLOCKED_MESSAGE, canRetry: false });
          return;
        }

        const body = await res.json();
        setState(
          body.finalLetterUnlocked
            ? { status: "ready" }
            : { status: "error", message: NOT_UNLOCKED_MESSAGE, canRetry: false }
        );
      } catch {
        if (!cancelled) {
          setState({ status: "error", message: CONNECTION_MESSAGE, canRetry: true });
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [retryToken]);

  if (state.status === "loading") {
    return (
      <main className="flex flex-1 items-center justify-center px-6 py-16 text-center">
        <p className="font-sans text-silver">Carregando...</p>
      </main>
    );
  }

  if (state.status === "error") {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-16 text-center">
        <p className="font-sans text-silver">{state.message}</p>
        <div className="flex gap-4">
          {state.canRetry && (
            <button
              type="button"
              onClick={() => {
                setState({ status: "loading" });
                setRetryToken((t) => t + 1);
              }}
              className="font-sans text-lilac underline transition duration-150 active:opacity-60"
            >
              Tentar novamente
            </button>
          )}
          <Link href="/" className="font-sans text-lilac underline transition duration-150 active:opacity-60">
            Voltar ao início
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-10 px-6 py-16 text-center">
      <AnimatePresence mode="wait">
        {stage === "letter" && (
          <motion.div
            key="letter"
            exit={{ opacity: 0, transition: { duration: 0.8 } }}
            className="flex flex-col items-center gap-10"
          >
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1 }}
              className="font-display text-xl md:text-2xl text-ivory whitespace-pre-line max-w-lg"
            >
              {closing.text}
            </motion.p>

            <motion.button
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 1, delay: 0.6 }}
              onClick={() => setStage("constellation")}
              className="rounded-full bg-lilac px-8 py-3 text-night font-sans transition duration-150 hover:bg-periwinkle active:scale-95"
            >
              Continuar
            </motion.button>
          </motion.div>
        )}

        {stage === "constellation" && (
          <ConstellationHeart key="constellation" onFormed={() => setStage("final")} />
        )}

        {stage === "final" && <FinalWords key="final" />}
      </AnimatePresence>
    </main>
  );
}
