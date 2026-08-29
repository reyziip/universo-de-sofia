"use client";

import { motion, useReducedMotion } from "framer-motion";
import { HEART_PATH } from "@/lib/content/heartPath";
import { useIsMobile } from "@/lib/hooks/useIsMobile";

type HeartCelebrationProps = {
  onFinished: () => void;
};

const PARTICLE_COUNT = 14;
const MOBILE_PARTICLE_COUNT = 8;
const PARTICLE_ANGLES = Array.from({ length: PARTICLE_COUNT }, (_, i) => (i * 360) / PARTICLE_COUNT);
const MOBILE_PARTICLE_ANGLES = Array.from(
  { length: MOBILE_PARTICLE_COUNT },
  (_, i) => (i * 360) / MOBILE_PARTICLE_COUNT
);
const PARTICLE_COLORS = ["bg-lilac", "bg-periwinkle", "bg-ivory", "bg-rose"];

const BURSTS = [
  { left: "26%", top: "30%", delay: 0, size: 1 },
  { left: "72%", top: "24%", delay: 0.26, size: 0.85 },
  { left: "50%", top: "46%", delay: 0.5, size: 1.15 },
  { left: "18%", top: "60%", delay: 0.78, size: 0.9 },
  { left: "80%", top: "58%", delay: 1.0, size: 1 },
  { left: "50%", top: "20%", delay: 1.22, size: 0.75 },
];

// Estrelinhas ambientes que cintilam por cima de toda a sequência,
// preenchendo o céu enquanto os fogos estouram e o coração se desenha.
const TWINKLES = [
  { left: "12%", top: "18%", delay: 0.2, size: 3 },
  { left: "88%", top: "14%", delay: 0.6, size: 2.5 },
  { left: "8%", top: "45%", delay: 1.0, size: 2 },
  { left: "92%", top: "40%", delay: 1.4, size: 3 },
  { left: "15%", top: "78%", delay: 1.8, size: 2.5 },
  { left: "85%", top: "75%", delay: 0.9, size: 2 },
  { left: "50%", top: "85%", delay: 1.6, size: 2.5 },
  { left: "35%", top: "10%", delay: 2.1, size: 2 },
];

// Tempo total da sequência (fogos -> coração desenhado -> S revelado -> pulso -> some).
// Mantido em sincronia com os delays/durations usados abaixo.
export const HEART_CELEBRATION_DURATION_MS = 5800;

/**
 * CSS puro (ver globals.css) em vez de framer-motion: no pico, várias
 * dessas se sobrepõem e chegam a somar ~90 partículas animando ao mesmo
 * tempo no desktop — controladas por JS a cada frame, isso é exatamente o
 * tipo de coisa que travava no celular. Em CSS a GPU cuida sozinha.
 */
function Firework({
  left,
  top,
  delay,
  size,
  angles,
}: {
  left: string;
  top: string;
  delay: number;
  size: number;
  angles: number[];
}) {
  return (
    <div className="absolute" style={{ left, top }}>
      <span
        className="absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ivory"
        style={
          {
            "--flash-end-scale": 2.6 * size,
            animationName: "burst-flash",
            animationDuration: "0.5s",
            animationDelay: `${delay}s`,
            animationTimingFunction: "ease-out",
            animationFillMode: "both",
          } as React.CSSProperties
        }
      />
      {angles.map((angle, i) => {
        const rad = (angle * Math.PI) / 180;
        const distance = (48 + (i % 3) * 15) * size;
        const dx = Math.cos(rad) * distance;
        const dy = Math.sin(rad) * distance + 22;
        const particleSize = i % 4 === 0 ? 6 : 4;
        return (
          <span
            key={i}
            className={`absolute rounded-full ${PARTICLE_COLORS[i % PARTICLE_COLORS.length]}`}
            style={
              {
                width: particleSize,
                height: particleSize,
                marginLeft: -particleSize / 2,
                marginTop: -particleSize / 2,
                "--burst-x": `${dx}px`,
                "--burst-y": `${dy}px`,
                "--burst-end-scale": 0.3,
                animationName: "burst-particle",
                animationDuration: "1.25s",
                animationDelay: `${delay}s`,
                animationTimingFunction: "ease-out",
                animationFillMode: "both",
              } as React.CSSProperties
            }
          />
        );
      })}
    </div>
  );
}

/**
 * Recompensa ao completar os 20 cliques: uma saraivada de fogos de
 * artifício (paleta do próprio site) sob um céu de estrelinhas, seguida
 * de um coração sendo desenhado a traço, que se preenche, revela um "S"
 * no meio e pulsa antes de tudo desvanecer. onFinished é chamado quando a
 * sequência termina, para o chamador desmontar a celebração e zerar o
 * contador de cliques.
 */
export function HeartCelebration({ onFinished }: HeartCelebrationProps) {
  const reduceMotion = useReducedMotion();
  const isMobile = useIsMobile();
  const duration = reduceMotion ? 0.9 : HEART_CELEBRATION_DURATION_MS / 1000;

  // No pico, os fogos se sobrepõem e chegam a animar ~100 elementos ao
  // mesmo tempo — no celular, menos fogos e menos partículas por fogo.
  const bursts = isMobile ? BURSTS.slice(0, 4) : BURSTS;
  const twinkles = isMobile ? TWINKLES.slice(0, 4) : TWINKLES;
  const particleAngles = isMobile ? MOBILE_PARTICLE_ANGLES : PARTICLE_ANGLES;

  return (
    <motion.div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-[300] flex items-center justify-center overflow-hidden bg-night"
      initial={{ opacity: 0 }}
      animate={{ opacity: [0, 1, 1, 0] }}
      transition={{ duration, times: reduceMotion ? [0, 0.1, 0.75, 1] : [0, 0.05, 0.85, 1] }}
      onAnimationComplete={onFinished}
    >
      {!reduceMotion &&
        twinkles.map((star, index) => (
          <motion.span
            key={index}
            className="absolute rounded-full bg-ivory"
            style={{ left: star.left, top: star.top, width: star.size, height: star.size }}
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: [0, 1, 0], scale: [0, 1.4, 0.6] }}
            transition={{
              duration: 1.6,
              delay: star.delay,
              repeat: 1,
              repeatDelay: 0.4,
              ease: "easeInOut",
            }}
          />
        ))}

      {!reduceMotion &&
        bursts.map((burst, index) => (
          <Firework
            key={index}
            left={burst.left}
            top={burst.top}
            delay={burst.delay}
            size={burst.size}
            angles={particleAngles}
          />
        ))}

      {/* Glow radial atrás do coração — cresce junto com o desenho do traço. */}
      <motion.div
        className="absolute h-40 w-40 rounded-full bg-rose blur-3xl sm:h-56 sm:w-56"
        initial={{ opacity: 0, scale: 0.6 }}
        animate={{ opacity: [0, 0.45, 0.3], scale: [0.6, 1.15, 1.05] }}
        transition={{
          duration: reduceMotion ? 0.4 : 2.2,
          delay: reduceMotion ? 0 : 1.1,
          ease: "easeOut",
        }}
      />

      <motion.svg
        viewBox="0 0 24 24"
        className="relative h-36 w-36 overflow-visible sm:h-48 sm:w-48"
        initial={{ scale: 0.9 }}
        animate={{ scale: [0.9, 1, 1.08, 1] }}
        transition={{
          duration: reduceMotion ? 0.6 : 3.5,
          delay: reduceMotion ? 0.1 : 1.3,
          times: [0, 0.5, 0.78, 1],
          ease: "easeOut",
        }}
      >
        {/* Sem drop-shadow animado no celular: um filtro em cima de um
            path cujo próprio traçado (pathLength) está mudando a cada
            frame força o navegador a recalcular o efeito repetidas vezes
            — é um dos maiores custos desta cena inteira no mobile. O
            glow radial logo acima já dá o brilho por trás; no
            desktop mantém o filtro, mais barato de sobra por lá. */}
        <motion.path
          d={HEART_PATH}
          fill="none"
          className="stroke-rose"
          strokeWidth={0.6}
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{
            pathLength: { duration: reduceMotion ? 0.4 : 1.5, delay: reduceMotion ? 0 : 1.3, ease: "easeInOut" },
            opacity: { duration: 0.3, delay: reduceMotion ? 0 : 1.3 },
          }}
          style={isMobile ? undefined : { filter: "drop-shadow(0 0 10px rgba(220,182,213,0.65))" }}
        />
        <motion.path
          d={HEART_PATH}
          className="fill-rose"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.7, delay: reduceMotion ? 0.2 : 2.7, ease: "easeOut" }}
          style={isMobile ? undefined : { filter: "drop-shadow(0 0 22px rgba(220,182,213,0.6))" }}
        />
        <motion.text
          x="12"
          y="12.8"
          textAnchor="middle"
          dominantBaseline="central"
          className="fill-night font-display italic"
          style={{ fontSize: 8.5, fontWeight: 700 }}
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: reduceMotion ? 0.3 : 3.15, ease: "easeOut" }}
        >
          S
        </motion.text>
      </motion.svg>
    </motion.div>
  );
}
