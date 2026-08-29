"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { fetchWithTimeout } from "@/lib/utils/fetchWithTimeout";
import { CodeInput } from "@/components/gifts/CodeInput";
import { TitleFlourish } from "@/components/effects/TitleFlourish";
import { notifyJourneyProgress } from "@/lib/progress/journey";
import { useIsMobile } from "@/lib/hooks/useIsMobile";

// Poucas estrelas discretas atrás do livro — posições fixas (não
// aleatórias) para o servidor e o cliente renderizarem exatamente igual.
const BOOK_STARS = [
  { top: "6%", left: "14%", size: 2, duration: 3.4, delay: 0 },
  { top: "12%", left: "82%", size: 1.5, duration: 2.8, delay: 0.6 },
  { top: "22%", left: "50%", size: 2, duration: 3.8, delay: 1.1 },
  { top: "36%", left: "10%", size: 1.5, duration: 3, delay: 0.3 },
  { top: "40%", left: "90%", size: 2, duration: 3.5, delay: 1.5 },
  { top: "82%", left: "20%", size: 1.5, duration: 2.9, delay: 0.8 },
  { top: "88%", left: "78%", size: 2, duration: 3.2, delay: 1.3 },
];

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | {
      status: "ready";
      unlocked: boolean;
      imageUrl: string | null;
      transcript: string | null;
      locationClue: string;
    };

export default function LetterPage() {
  const reduceMotion = useReducedMotion();
  const isMobile = useIsMobile();
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [retryToken, setRetryToken] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const res = await fetchWithTimeout("/api/letter");
        if (cancelled) return;

        if (res.status === 401) {
          setState({
            status: "error",
            message: "Sua sessão não foi encontrada. Atualize a página ou volte ao início.",
          });
          return;
        }

        if (!res.ok) {
          const body = await res.json().catch(() => null);
          setState({
            status: "error",
            message: body?.error ?? "A carta ainda não foi desbloqueada.",
          });
          return;
        }

        const body = await res.json();
        setState({
          status: "ready",
          unlocked: body.unlocked,
          imageUrl: body.imageUrl,
          transcript: body.transcript,
          locationClue: body.locationClue,
        });
      } catch {
        if (!cancelled) {
          setState({
            status: "error",
            message: "Sua conexão parece instável. Tente novamente.",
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
          <Link href="/" className="font-sans text-lilac underline transition duration-150 active:opacity-60">
            Voltar ao início
          </Link>
        </div>
      </main>
    );
  }

  const { unlocked, locationClue } = state;

  async function handleUnlock(code: string) {
    let res: Response;
    try {
      res = await fetchWithTimeout("/api/letter/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
    } catch {
      return { correct: false, warning: "Sua conexão parece instável. Tente novamente." };
    }

    const body = await res.json().catch(() => null);

    if (res.ok && body?.correct) {
      setState({
        status: "ready",
        unlocked: true,
        imageUrl: body.imageUrl,
        transcript: body.transcript,
        locationClue,
      });
      notifyJourneyProgress();
      return { correct: true };
    }

    return { correct: false };
  }

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-8 px-6 py-16 text-center">
      <AnimatePresence mode="wait">
        {!unlocked ? (
          <motion.div
            key="closed"
            exit={{ opacity: 0, y: -10 }}
            className="flex flex-col items-center gap-8 max-w-md"
          >
            <p className="font-sans text-silver whitespace-pre-line">
              Você encontrou os quatro presentes.
              {"\n\n"}Desbloqueou todos os capítulos.
              {"\n\n"}Revelou todas as peças.
              {"\n\n"}Mas ainda falta a parte mais importante.
              {"\n\n"}Existem coisas que um site não consegue dizer por mim.
              {"\n\n"}Por isso, o último passo não é uma pergunta, um código ou uma
              fotografia.
              {"\n\n"}São palavras escritas por alguém que ama você profundamente.
            </p>

            {locationClue && (
              <p className="font-sans text-sm text-lilac/90 whitespace-pre-line rounded-xl border border-lilac/30 bg-lilac/5 px-5 py-4">
                {locationClue}
              </p>
            )}

            <p className="font-sans text-sm text-silver/70">
              Digite o código escrito na carta física para abri-la aqui também.
            </p>

            <CodeInput onSubmit={handleUnlock} />

            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.8, delay: reduceMotion ? 0 : 0.3, ease: "easeOut" }}
              className="flex flex-col items-center gap-2 rounded-2xl border border-lilac/40 bg-lilac/10 px-8 py-5 shadow-[0_0_30px_rgba(201,162,255,0.12)]"
            >
              <p className="font-sans text-xs tracking-[0.25em] uppercase text-lilac/80">
                Guarde essa senha, você irá precisar!
              </p>
              <p className="font-display text-3xl tracking-[0.4em] text-ivory">000</p>
            </motion.div>
          </motion.div>
        ) : (
          <motion.div
            key="open"
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: reduceMotion ? 0 : 1, ease: "easeOut" }}
            className="relative flex w-full max-w-md flex-col items-center gap-7 py-6"
          >
            {/* algumas estrelas discretas, surgindo devagar atrás do livro */}
            {!reduceMotion && (
              <div className="pointer-events-none absolute inset-0" aria-hidden>
                {BOOK_STARS.map((star, index) => (
                  <motion.span
                    key={index}
                    className="absolute rounded-full bg-ivory"
                    style={{ top: star.top, left: star.left, width: star.size, height: star.size }}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: [0.15, 0.85, 0.15] }}
                    transition={{
                      duration: star.duration,
                      repeat: Infinity,
                      delay: 0.4 + star.delay,
                      ease: "easeInOut",
                    }}
                  />
                ))}
              </div>
            )}

            {/* brilho lilás discreto atrás do livro */}
            <motion.div
              className={`pointer-events-none absolute left-1/2 top-[34%] h-52 w-52 -translate-x-1/2 -translate-y-1/2 rounded-full bg-lilac/20 sm:h-64 sm:w-64 ${isMobile ? "blur-2xl" : "blur-3xl"}`}
              initial={reduceMotion ? false : { opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: reduceMotion ? 0 : 1.3, delay: reduceMotion ? 0 : 0.5, ease: "easeOut" }}
            />

            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduceMotion ? 0 : 1.1, delay: reduceMotion ? 0 : 0.8, ease: "easeOut" }}
              className="relative w-44 sm:w-56 md:w-64"
            >
              <Image
                src="/images/livro.png"
                alt="Livro artesanal com nossas memórias"
                width={1024}
                height={1536}
                priority
                sizes="(min-width: 768px) 256px, (min-width: 640px) 224px, 176px"
                className="h-auto w-full drop-shadow-[0_25px_50px_rgba(201,162,255,0.3)]"
              />
            </motion.div>

            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.9, delay: reduceMotion ? 0 : 1.6, ease: "easeOut" }}
              className="flex flex-col items-center gap-3"
            >
              <h1 className="font-display text-3xl italic text-ivory sm:text-4xl">
                Um livro sobre nós
              </h1>
              <TitleFlourish />
            </motion.div>

            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.9, delay: reduceMotion ? 0 : 2, ease: "easeOut" }}
              className="flex max-w-sm flex-col items-center gap-3"
            >
              <p className="font-sans text-silver">Algumas histórias merecem ser guardadas.</p>
              <p className="font-sans text-sm text-silver/60">
                Este livro reúne pequenos pedaços da nossa história.
              </p>
            </motion.div>

            <motion.p
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: reduceMotion ? 0 : 0.9, delay: reduceMotion ? 0 : 2.4, ease: "easeOut" }}
              className="font-sans text-[11px] tracking-[0.2em] text-lilac/50 uppercase"
            >
              Presente colecionado · Livro sobre nós
            </motion.p>

            <motion.div
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: reduceMotion ? 0 : 0.9, delay: reduceMotion ? 0 : 2.7, ease: "easeOut" }}
            >
              <Link
                href="/encerramento"
                className="rounded-full bg-lilac px-8 py-3 text-night font-sans transition duration-150 hover:bg-periwinkle active:scale-95"
              >
                Continuar
              </Link>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
