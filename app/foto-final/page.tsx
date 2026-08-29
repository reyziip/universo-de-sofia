"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, type Variants } from "framer-motion";
import { TornPhoto } from "@/components/puzzle/TornPhoto";
import { PuzzleAssembly } from "@/components/puzzle/PuzzleAssembly";
import { fetchSessionSnapshot } from "@/lib/utils/fetchSessionSnapshot";
import { consumePrefetch } from "@/lib/progress/prefetchCache";

type Stage = "assembling" | "revealed" | "torn";

const REVEAL_LINES = [
  "20 anos.",
  "20 perguntas.",
  "20 partes da nossa fotografia.",
  "Agora você consegue ver a imagem inteira.",
  "Mas ela representa apenas um instante de tudo o que vivemos.",
];

const REVEAL_LIST_VARIANTS: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.85, delayChildren: 0.2 } },
};

const REVEAL_LINE_VARIANTS: Variants = {
  hidden: { opacity: 0, y: 14, filter: "blur(6px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 1, ease: "easeOut" },
  },
};

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string; canRetry: boolean }
  | { status: "ready"; mainPhotoUrl: string };

function deriveSessionState(body: { currentChapter: number; mainPhotoUrl: string }): LoadState {
  if (body.currentChapter <= 5) {
    return {
      status: "error",
      message: "Esta parte da história ainda não foi desbloqueada.",
      canRetry: false,
    };
  }
  return { status: "ready", mainPhotoUrl: body.mainPhotoUrl };
}

export default function FinalPhotoPage() {
  // O Capítulo 5 já buscou a sessão em segundo plano assim que as perguntas
  // terminaram — se chegou a tempo, mostra ela na hora em vez de
  // "Carregando...", enquanto o efeito abaixo revalida silenciosamente com
  // o servidor.
  const [state, setState] = useState<LoadState>(() => {
    const prefetched = consumePrefetch<{ currentChapter: number; mainPhotoUrl: string }>("session");
    return prefetched ? deriveSessionState(prefetched) : { status: "loading" };
  });
  const [stage, setStage] = useState<Stage>("assembling");
  const [retryToken, setRetryToken] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const res = await fetchSessionSnapshot();
        if (cancelled) return;

        if (res.status === 401) {
          setState({
            status: "error",
            message: "Sua sessão não foi encontrada. Atualize a página ou volte ao início.",
            canRetry: false,
          });
          return;
        }

        if (!res.ok) {
          setState({
            status: "error",
            message: "Não foi possível carregar esta seção.",
            canRetry: false,
          });
          return;
        }

        const body = await res.json();
        setState(deriveSessionState(body));
      } catch {
        if (!cancelled) {
          setState({
            status: "error",
            message: "Sua conexão parece instável. Tente novamente.",
            canRetry: true,
          });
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
        {stage === "assembling" ? (
          <PuzzleAssembly
            key="assembling"
            imageSrc={state.mainPhotoUrl}
            onComplete={() => setStage("revealed")}
          />
        ) : (
          <motion.div
            key="story"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="flex flex-col items-center gap-10"
          >
            <TornPhoto imageSrc={state.mainPhotoUrl} torn={stage === "torn"} />

            {stage === "revealed" ? (
              <div className="flex flex-col items-center gap-6 max-w-md">
                <motion.div
                  variants={REVEAL_LIST_VARIANTS}
                  initial="hidden"
                  animate="visible"
                  className="font-sans text-silver flex flex-col gap-3"
                >
                  {REVEAL_LINES.map((line) => (
                    <motion.p
                      key={line}
                      variants={REVEAL_LINE_VARIANTS}
                      style={{ textShadow: "0 0 14px rgba(201,162,255,0.35)" }}
                    >
                      {line}
                    </motion.p>
                  ))}
                </motion.div>
                <motion.button
                  type="button"
                  onClick={() => setStage("torn")}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: REVEAL_LINES.length * 0.85 + 0.4 }}
                  className="rounded-full bg-lilac px-8 py-3 text-night font-sans transition duration-150 hover:bg-periwinkle active:scale-95"
                >
                  Continuar
                </motion.button>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-6 max-w-md">
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.8 }}
                  className="font-sans text-silver whitespace-pre-line"
                >
                  Você completou nossa fotografia.
                  {"\n\n"}Mas esta ainda é apenas uma imagem feita de luz e pixels.
                  {"\n\n"}A versão verdadeira existe fora desta tela.
                </motion.p>
                <Link
                  href="/presente/4"
                  className="rounded-full bg-lilac px-8 py-3 text-night font-sans transition duration-150 hover:bg-periwinkle active:scale-95 tracking-wide uppercase text-sm"
                >
                  CONTINUAR
                </Link>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
