"use client";

import { motion, useReducedMotion } from "framer-motion";

type ProgressBarProps = {
  unlocked: number;
  total: number;
  label?: string;
};

export function ProgressBar({ unlocked, total, label }: ProgressBarProps) {
  const reduceMotion = useReducedMotion();
  const percent = Math.min(100, Math.round((unlocked / total) * 100));

  return (
    <div className="w-full max-w-sm">
      <div className="flex justify-between text-xs tracking-[0.15em] uppercase text-silver/70 mb-4 font-sans">
        <span>{label ?? "Peças reveladas"}</span>
        <span className="tabular-nums">
          {unlocked} de {total}
        </span>
      </div>

      <div className="relative h-4">
        <div className="absolute top-1/2 h-[2px] w-full -translate-y-1/2 rounded-full bg-silver/15" />

        {/* Preenche via scaleX (GPU/composição) em vez de width (layout) —
            a origem fica presa à esquerda, então só "estica" visualmente,
            igual ao efeito de largura anterior. */}
        <motion.div
          className="absolute top-1/2 h-[2px] w-full -translate-y-1/2 rounded-full bg-gradient-to-r from-lilac to-periwinkle"
          style={{ transformOrigin: "left" }}
          initial={{ scaleX: 0 }}
          animate={{ scaleX: percent / 100 }}
          transition={{ duration: reduceMotion ? 0 : 0.9, ease: "easeOut" }}
        />

        {Array.from({ length: total }, (_, index) => {
          const atPercent = total > 1 ? (index / (total - 1)) * 100 : 0;
          const reached = index < unlocked;
          return (
            <span
              key={index}
              className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 text-[7px] leading-none transition-colors duration-700 ${
                reached ? "text-ivory" : "text-silver/25"
              }`}
              style={{
                left: `${atPercent}%`,
                textShadow: reached ? "0 0 4px rgba(201, 162, 255, 0.85)" : undefined,
              }}
            >
              ✦
            </span>
          );
        })}

        <motion.div
          className="absolute top-1/2 h-2.5 w-2.5 -translate-y-1/2 -translate-x-1/2 rounded-full bg-lilac"
          style={{ boxShadow: "0 0 9px 2px rgba(201, 162, 255, 0.75)" }}
          initial={false}
          animate={{ left: `${percent}%`, opacity: percent > 0 ? 1 : 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.9, ease: "easeOut" }}
        >
          {!reduceMotion && percent > 0 && percent < 100 && (
            <span
              className="absolute inset-0 rounded-full bg-lilac"
              style={{
                animationName: "ripple-pulse",
                animationDuration: "2.2s",
                animationTimingFunction: "ease-in-out",
                animationIterationCount: "infinite",
              }}
            />
          )}
        </motion.div>
      </div>
    </div>
  );
}
