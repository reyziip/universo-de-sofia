"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CornerFlower } from "@/components/puzzle/CornerFlower";
import { Button } from "@/components/ui/Button";

type MemoryRevealProps = {
  title: string;
  message: string;
  onContinue: () => void;
};

/**
 * Etapa intermediária entre escolher uma alternativa e avançar para a
 * próxima pergunta: revela a mensagem pessoal ligada à alternativa
 * escolhida. Puramente aditiva — só aparece quando existe uma mensagem
 * mapeada em lib/content/memory-responses.ts para a alternativa selecionada.
 */
export function MemoryReveal({ title, message, onContinue }: MemoryRevealProps) {
  const reduceMotion = useReducedMotion();
  const [showButton, setShowButton] = useState(false);

  useEffect(() => {
    const revealDelay = 600 + Math.min(message.length, 220) * 18;
    const timeout = setTimeout(() => setShowButton(true), revealDelay);
    return () => clearTimeout(timeout);
  }, [message]);

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={reduceMotion ? undefined : { opacity: 0, scale: 0.98 }}
      transition={{ duration: reduceMotion ? 0 : 0.4, ease: "easeOut" }}
      className="relative w-full max-w-md overflow-hidden rounded-[32px] border border-white/5 px-6 py-10 sm:px-10 sm:py-12"
    >
      {/* Sem Starfield própria aqui de propósito — PuzzleShowcase, que fica
          visível na mesma tela o tempo todo, já tem a dela; duplicar
          rodava duas animações de fundo idênticas ao mesmo tempo. */}

      <CornerFlower className="pointer-events-none absolute left-3 top-3 h-7 w-7 text-periwinkle/60 sm:h-8 sm:w-8" />
      <CornerFlower className="pointer-events-none absolute right-3 top-3 h-7 w-7 -scale-x-100 text-periwinkle/60 sm:h-8 sm:w-8" />
      <CornerFlower className="pointer-events-none absolute bottom-3 left-3 h-7 w-7 -scale-y-100 text-lilac/50 sm:h-8 sm:w-8" />
      <CornerFlower className="pointer-events-none absolute bottom-3 right-3 h-7 w-7 -scale-x-100 -scale-y-100 text-lilac/50 sm:h-8 sm:w-8" />

      <div className="relative flex flex-col items-center gap-6 text-center">
        <motion.span
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-3xl"
          aria-hidden
        >
          ✨
        </motion.span>

        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="font-display text-xl italic text-ivory sm:text-2xl"
        >
          {title}
        </motion.p>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.2, delay: 0.5 }}
          className="font-sans text-sm leading-relaxed text-silver sm:text-base"
        >
          {message}
        </motion.p>

        <AnimatePresence>
          {showButton && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <Button onClick={onContinue}>Continuar</Button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
