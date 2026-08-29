"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

const DEFAULT_MESSAGES = [
  "Carregando lembranças...",
  "Organizando estrelas...",
  "Preparando surpresas...",
];

const MESSAGE_DURATION_MS = 4000;

const SPARKLES = [
  { top: "20%", left: "20%" },
  { top: "75%", left: "24%" },
  { top: "30%", left: "80%" },
  { top: "72%", left: "78%" },
];

type LoadingSequenceProps = {
  messages?: string[];
  onComplete: () => void;
};

/**
 * Ponte cinematográfica entre telas: mostra cada mensagem por ~4s, com
 * fade + blur + glow, antes de avançar. Chama onComplete depois da última.
 */
export function LoadingSequence({ messages = DEFAULT_MESSAGES, onComplete }: LoadingSequenceProps) {
  const [index, setIndex] = useState(0);
  const reduceMotion = useReducedMotion();
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      if (index + 1 >= messages.length) {
        onCompleteRef.current();
        return;
      }
      setIndex((i) => i + 1);
    }, MESSAGE_DURATION_MS);

    return () => clearTimeout(timeout);
  }, [index, messages.length]);

  return (
    <div className="relative flex min-h-[16rem] w-full items-center justify-center px-6">
      {!reduceMotion &&
        SPARKLES.map((sparkle, sparkleIndex) => (
          <motion.span
            key={`${index}-${sparkleIndex}`}
            className="absolute h-1 w-1 rounded-full bg-lilac"
            style={{ top: sparkle.top, left: sparkle.left }}
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: [0, 0.8, 0], scale: [0, 1.4, 0.8] }}
            transition={{ duration: 1.1, delay: sparkleIndex * 0.12, ease: "easeOut" }}
          />
        ))}

      <AnimatePresence mode="wait">
        <motion.p
          key={index}
          initial={reduceMotion ? false : { opacity: 0, y: 10, filter: "blur(8px)" }}
          animate={{
            opacity: 1,
            y: 0,
            filter: "blur(0px)",
            textShadow: reduceMotion
              ? "0 0 10px rgba(201,162,255,0.35)"
              : [
                  "0 0 0px rgba(201,162,255,0)",
                  "0 0 18px rgba(201,162,255,0.55)",
                  "0 0 10px rgba(201,162,255,0.35)",
                ],
          }}
          exit={reduceMotion ? undefined : { opacity: 0, y: -10, filter: "blur(8px)" }}
          transition={{ duration: reduceMotion ? 0 : 0.7, ease: "easeOut" }}
          className="font-playfair text-xl italic text-text-warm sm:text-2xl"
        >
          {messages[index]}
        </motion.p>
      </AnimatePresence>
    </div>
  );
}
