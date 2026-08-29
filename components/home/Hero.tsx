"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Countdown } from "@/components/home/Countdown";
import { PreparationCard } from "@/components/home/PreparationCard";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { TitleFlourish } from "@/components/effects/TitleFlourish";
import { CornerFlower } from "@/components/puzzle/CornerFlower";
import { opening } from "@/lib/content/copy";
import { hasEarlyAccess, hasPartyArrived } from "@/lib/content/countdown";

type HeroProps = {
  /** true quando um admin logado está vendo a página — pula o bloqueio pra testar o site. */
  isAdminPreview?: boolean;
};

/**
 * Corpo da Tela 1 — data, título com glow, subtítulo, contagem regressiva,
 * cartão de instruções e CTA. app/page.tsx só monta isto sobre o
 * StarBackground.
 */
export function Hero({ isAdminPreview = false }: HeroProps) {
  const reduceMotion = useReducedMotion();
  const [unlocked, setUnlocked] = useState(isAdminPreview);

  useEffect(() => {
    if (isAdminPreview) return;
    const check = () => setUnlocked(hasPartyArrived() || hasEarlyAccess());
    check();
    const interval = setInterval(check, 1000);
    return () => clearInterval(interval);
  }, [isAdminPreview]);

  return (
    <div className="relative mx-auto flex w-full max-w-2xl flex-col items-center px-6 py-16 text-center">
      <CornerFlower className="pointer-events-none absolute left-2 top-2 h-8 w-8 text-text-lavender/40 sm:left-4 sm:top-4" />
      <CornerFlower className="pointer-events-none absolute right-2 top-2 h-8 w-8 -scale-x-100 text-text-lavender/40 sm:right-4 sm:top-4" />

      <motion.p
        initial={reduceMotion ? false : { opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.8 }}
        className="mb-5 font-manrope text-sm font-light tracking-[0.35em] text-text-lavender uppercase"
      >
        {opening.dateLabel}
      </motion.p>

      <motion.h1
        initial={reduceMotion ? false : { opacity: 0, y: 16, filter: "blur(6px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={{ duration: reduceMotion ? 0 : 1.1, delay: reduceMotion ? 0 : 0.15 }}
        className="font-playfair text-5xl leading-tight text-text-warm sm:text-6xl md:text-7xl"
        style={{ textShadow: "0 0 40px rgba(201,162,255,0.35), 0 0 80px rgba(174,184,255,0.15)" }}
      >
        {opening.heading}
      </motion.h1>

      <motion.div
        initial={reduceMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: reduceMotion ? 0 : 1, delay: reduceMotion ? 0 : 0.5 }}
        className="my-6"
      >
        <TitleFlourish />
      </motion.div>

      <motion.p
        initial={reduceMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: reduceMotion ? 0 : 1, delay: reduceMotion ? 0 : 0.55 }}
        className="mb-12 max-w-md whitespace-pre-line font-manrope text-lg font-light text-text-lavender italic"
      >
        {opening.subheading}
      </motion.p>

      <Countdown />

      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.8, delay: reduceMotion ? 0 : 0.75 }}
        className="flex flex-col items-center gap-2"
      >
        {unlocked ? (
          <Link href="/preparacao">
            <PrimaryButton>{opening.ctaLabel} ✦</PrimaryButton>
          </Link>
        ) : (
          <>
            <PrimaryButton
              disabled
              aria-disabled="true"
              className="cursor-not-allowed opacity-40 grayscale saturate-50 hover:scale-100"
            >
              {opening.ctaLabel} ✦
            </PrimaryButton>
            <p className="font-manrope text-xs font-light tracking-wide text-text-lavender/50">
              {opening.lockedHint}
            </p>
          </>
        )}
      </motion.div>

      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.8, delay: reduceMotion ? 0 : 0.95 }}
        className="mt-12 w-full max-w-sm"
      >
        <PreparationCard
          icon={opening.instructions.icon}
          title={opening.instructions.title}
          items={opening.instructions.items}
          footer={opening.instructions.footer}
        />
      </motion.div>

      <CornerFlower className="pointer-events-none absolute bottom-2 left-2 h-8 w-8 -scale-y-100 text-lilac/30 sm:bottom-4 sm:left-4" />
      <CornerFlower className="pointer-events-none absolute bottom-2 right-2 h-8 w-8 -scale-x-100 -scale-y-100 text-lilac/30 sm:bottom-4 sm:right-4" />
    </div>
  );
}
