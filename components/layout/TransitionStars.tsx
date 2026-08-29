"use client";

import { motion } from "framer-motion";

/**
 * Posições fixas (não aleatórias) para não haver divergência entre o que
 * o servidor renderiza e o que o cliente hidrata — só a animação de
 * entrada/saída de cada estrela é que cria a sensação de espontaneidade.
 */
const STARS = [
  { top: "14%", left: "18%", size: 3, delay: 0 },
  { top: "22%", left: "78%", size: 4, delay: 0.03 },
  { top: "68%", left: "12%", size: 3, delay: 0.06 },
  { top: "80%", left: "85%", size: 5, delay: 0.02 },
  { top: "35%", left: "50%", size: 6, delay: 0.09 },
  { top: "55%", left: "30%", size: 3, delay: 0.05 },
  { top: "18%", left: "45%", size: 4, delay: 0.08 },
  { top: "88%", left: "40%", size: 3, delay: 0.04 },
];

/**
 * Brilho + estrelas que aparecem por cima da página durante a troca de
 * capítulo (ver PageTransition) — some sozinho depois de tocar.
 */
export function TransitionStars() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[60] overflow-hidden">
      <motion.div
        className="absolute left-1/2 top-1/2 h-32 w-32 -translate-x-1/2 -translate-y-1/2 rounded-full bg-lilac blur-xl"
        initial={{ opacity: 0, scale: 0.4 }}
        animate={{ opacity: [0, 0.35, 0], scale: [0.4, 1.5, 1.8] }}
        transition={{ duration: 0.5, ease: "easeOut" }}
      />
      {STARS.map((star, index) => (
        <motion.span
          key={index}
          className="absolute rounded-full bg-ivory"
          style={{ top: star.top, left: star.left, width: star.size, height: star.size }}
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: [0, 1, 0], scale: [0, 1.4, 0.6] }}
          transition={{ duration: 0.4, delay: star.delay, ease: "easeOut" }}
        />
      ))}
    </div>
  );
}
