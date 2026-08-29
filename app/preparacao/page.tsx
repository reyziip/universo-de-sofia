"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { TitleFlourish } from "@/components/effects/TitleFlourish";
import { CornerFlower } from "@/components/puzzle/CornerFlower";
import { LoadingSequence } from "@/components/home/LoadingSequence";
import { PreparationCard } from "@/components/home/PreparationCard";
import { GlassCard } from "@/components/ui/GlassCard";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { preparation } from "@/lib/content/copy";
import { useExperienceMusic } from "@/components/audio/ExperienceMusicProvider";

type Stage = "loading" | "content";

/**
 * Ponte emocional entre a abertura e o Capítulo 1: a transição
 * cinematográfica (Tela 2) toca automaticamente ao entrar na rota, depois
 * dá lugar à tela "Antes de começar" (Tela 3), que só então libera o CTA
 * para o Capítulo 1.
 */
export default function PreparationPage() {
  const reduceMotion = useReducedMotion();
  const [stage, setStage] = useState<Stage>("loading");
  const { startExperienceMusic } = useExperienceMusic();

  return (
    <main className="relative flex flex-1 items-center justify-center overflow-hidden px-6 py-16">
      <AnimatePresence mode="wait">
        {stage === "loading" ? (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: reduceMotion ? 0 : 0.5 } }}
            transition={{ duration: reduceMotion ? 0 : 0.6 }}
            className="w-full"
          >
            <LoadingSequence onComplete={() => setStage("content")} />
          </motion.div>
        ) : (
          <motion.div
            key="content"
            initial={reduceMotion ? false : { opacity: 0, y: 12, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: reduceMotion ? 0 : 0.9 }}
            className="relative mx-auto flex w-full max-w-2xl flex-col items-center text-center"
          >
            <CornerFlower className="pointer-events-none absolute left-2 top-2 h-8 w-8 text-text-lavender/40 sm:left-4 sm:top-4" />
            <CornerFlower className="pointer-events-none absolute right-2 top-2 h-8 w-8 -scale-x-100 text-text-lavender/40 sm:right-4 sm:top-4" />

            <motion.h1
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.9, delay: reduceMotion ? 0 : 0.15 }}
              className="font-playfair text-4xl text-text-warm sm:text-5xl"
              style={{ textShadow: "0 0 32px rgba(201,162,255,0.3)" }}
            >
              {preparation.heading}
            </motion.h1>

            <motion.div
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: reduceMotion ? 0 : 0.9, delay: reduceMotion ? 0 : 0.35 }}
              className="my-6"
            >
              <TitleFlourish />
            </motion.div>

            <motion.div
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: reduceMotion ? 0 : 1, delay: reduceMotion ? 0 : 0.4 }}
              className="mb-10 flex max-w-xl flex-col gap-4 font-manrope text-base font-light whitespace-pre-line text-text-lavender sm:text-lg"
            >
              {preparation.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </motion.div>

            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.9, delay: reduceMotion ? 0 : 0.6 }}
              className="mb-6 w-full max-w-md"
            >
              <PreparationCard
                icon={preparation.instructions.icon}
                title={preparation.instructions.title}
                items={preparation.instructions.items}
              />
            </motion.div>

            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.9, delay: reduceMotion ? 0 : 0.75 }}
              className="mb-10 w-full max-w-md"
            >
              <GlassCard>
                <div className="flex flex-col items-center gap-1.5 text-center">
                  <span className="mb-1 text-lg text-lilac" aria-hidden>
                    ♥
                  </span>
                  {preparation.welcome.lines.map((line) => (
                    <p key={line} className="font-manrope text-sm text-text-warm/85">
                      {line}
                    </p>
                  ))}
                </div>
              </GlassCard>
            </motion.div>

            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.8, delay: reduceMotion ? 0 : 0.9 }}
            >
              <Link href="/capitulo/1" onClick={startExperienceMusic}>
                <PrimaryButton>{preparation.ctaLabel}</PrimaryButton>
              </Link>
            </motion.div>

            <CornerFlower className="pointer-events-none absolute bottom-2 left-2 h-8 w-8 -scale-y-100 text-lilac/30 sm:bottom-4 sm:left-4" />
            <CornerFlower className="pointer-events-none absolute bottom-2 right-2 h-8 w-8 -scale-x-100 -scale-y-100 text-lilac/30 sm:bottom-4 sm:right-4" />
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
