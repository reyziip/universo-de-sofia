"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import journeyIcon from "@/app/icon.png";
import { useIsMobile } from "@/lib/hooks/useIsMobile";

const STAR_COUNT = 28;

// Tempo que as estrelas ficam espalhadas antes de partir rumo ao coração —
// dá um instante para o olho se acostumar com o céu antes do movimento.
const SCATTER_HOLD_MS = 1700;
// Espalhamento aleatório de largada de cada estrela, para a formação não
// parecer um bando andando em bloco.
const MAX_STAR_DELAY_MS = 900;
// Duração do voo até a posição final — mais longa e com easing suave para
// o gesto parecer deliberado, não apressado.
const FLIGHT_DURATION_MS = 2600;
const STARS_LANDED_MS = SCATTER_HOLD_MS + MAX_STAR_DELAY_MS + FLIGHT_DURATION_MS;

// O "S" só começa a aparecer depois que o contorno do coração já pousou.
const ICON_DELAY_MS = 350;
const ICON_FADE_MS = 1400;
const SETTLED_MS = STARS_LANDED_MS + ICON_DELAY_MS + ICON_FADE_MS;

// Quanto tempo o coração fica parado, já formado, com efeitos suaves,
// antes de avançar para a próxima parte.
const HOLD_MS = 5500;
const ADVANCE_MS = SETTLED_MS + HOLD_MS;

const REDUCED_MOTION_ADVANCE_MS = 2200;

const FLIGHT_EASE = [0.16, 1, 0.3, 1] as const;

/**
 * Curva paramétrica clássica do coração, amostrada em pontos que viram
 * a posição final de cada estrela — matemática, não aleatória, para o
 * contorno sair sempre certinho.
 */
function heartPoint(t: number, scale: number) {
  const x = 16 * Math.sin(t) ** 3;
  const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
  return { x: x * scale, y: -y * scale };
}

function randomScatter() {
  const angle = Math.random() * Math.PI * 2;
  const radius = 90 + Math.random() * 230;
  return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
}

type ConstellationHeartProps = {
  /** Chamado depois que o coração se forma e fica visível por um tempo. */
  onFormed?: () => void;
};

/**
 * Estrelas espalhadas lentamente se movem e desenham um coração ao redor
 * do ícone "S" — o pagamento visual depois de toda a jornada, ligando de
 * volta ao tema espacial da experiência da NASA. Fica parado, brilhando,
 * por alguns segundos antes de avançar.
 */
export function ConstellationHeart({ onFormed }: ConstellationHeartProps) {
  const reduceMotion = useReducedMotion();
  const isMobile = useIsMobile();

  const [stars] = useState(() =>
    Array.from({ length: STAR_COUNT }, (_, i) => {
      const t = (i / STAR_COUNT) * Math.PI * 2;
      return {
        start: randomScatter(),
        target: heartPoint(t, 7.2),
        size: 2 + Math.round(Math.random() * 2),
        delay: Math.random() * (MAX_STAR_DELAY_MS / 1000),
        twinkleDelay: Math.random() * 2,
        twinkleDuration: 2.2 + Math.random() * 1.6,
      };
    })
  );
  // No celular, metade das estrelas já desenha um coração reconhecível —
  // 28 animações simultâneas de voo/brilho pesam bastante numa GPU fraca.
  const visibleStars = isMobile ? stars.filter((_, index) => index % 2 === 0) : stars;

  const [formedByTimer, setFormedByTimer] = useState(false);
  const [settledByTimer, setSettledByTimer] = useState(false);
  const formed = Boolean(reduceMotion) || formedByTimer;
  const settled = Boolean(reduceMotion) || settledByTimer;
  // Efeitos de "respiração" em loop só rodam com a preferência de movimento
  // reduzido desligada — para quem pediu menos animação, o coração some
  // pronto e parado, sem oscilar.
  const idle = settled && !reduceMotion;
  // Animar "filter" (drop-shadow) em loop é caro de repintar — no celular
  // mantém o brilho fixo em vez de pulsando.
  const idleGlow = idle && !isMobile;

  useEffect(() => {
    if (reduceMotion) return;
    const timer = setTimeout(() => setFormedByTimer(true), SCATTER_HOLD_MS);
    return () => clearTimeout(timer);
  }, [reduceMotion]);

  useEffect(() => {
    if (reduceMotion || !formed) return;
    const timer = setTimeout(() => setSettledByTimer(true), STARS_LANDED_MS + ICON_DELAY_MS + ICON_FADE_MS - SCATTER_HOLD_MS);
    return () => clearTimeout(timer);
  }, [formed, reduceMotion]);

  useEffect(() => {
    if (!formed) return;
    const timer = setTimeout(
      () => onFormed?.(),
      reduceMotion ? REDUCED_MOTION_ADVANCE_MS : ADVANCE_MS - SCATTER_HOLD_MS
    );
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formed, reduceMotion]);

  return (
    <motion.div
      className="fixed inset-0 overflow-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: reduceMotion ? 0 : 1.4 } }}
      transition={{ duration: 0.8 }}
    >
      <motion.div
        className={`pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-lilac/25 ${
          isMobile ? "h-64 w-64 blur-2xl" : "h-[26rem] w-[26rem] blur-3xl"
        }`}
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{
          opacity: idle ? [0.25, 0.5, 0.25] : settled ? 0.4 : formed ? 0.2 : 0,
          scale: idle ? [0.95, 1.08, 0.95] : 1,
        }}
        transition={
          idle
            ? { duration: 3.6, repeat: Infinity, ease: "easeInOut" }
            : { duration: reduceMotion ? 0 : 1.2, ease: "easeInOut" }
        }
      />

      {visibleStars.map((star, index) => (
        <motion.span
          key={index}
          className="absolute left-1/2 top-1/2 rounded-full bg-ivory"
          style={{ width: star.size, height: star.size }}
          initial={{ x: star.start.x, y: star.start.y, opacity: 0 }}
          animate={{
            x: formed ? star.target.x : star.start.x,
            y: formed ? star.target.y : star.start.y,
            opacity: idle ? [1, 0.55, 1] : 1,
          }}
          transition={{
            x: { duration: reduceMotion ? 0 : FLIGHT_DURATION_MS / 1000, delay: star.delay, ease: FLIGHT_EASE },
            y: { duration: reduceMotion ? 0 : FLIGHT_DURATION_MS / 1000, delay: star.delay, ease: FLIGHT_EASE },
            opacity: idle
              ? {
                  duration: star.twinkleDuration,
                  delay: star.twinkleDelay,
                  repeat: Infinity,
                  ease: "easeInOut",
                }
              : { duration: reduceMotion ? 0 : 0.6 },
          }}
        />
      ))}

      <motion.div
        className="absolute left-1/2 top-1/2 h-10 w-10 -translate-x-1/2 -translate-y-1/2"
        initial={{ opacity: 0, scale: 0.6 }}
        animate={{
          opacity: formed ? 1 : 0,
          scale: idle ? [1, 1.08, 1] : formed ? 1 : 0.6,
          filter: idleGlow
            ? [
                "drop-shadow(0 0 10px rgba(201, 162, 255, 0.85))",
                "drop-shadow(0 0 20px rgba(201, 162, 255, 1))",
                "drop-shadow(0 0 10px rgba(201, 162, 255, 0.85))",
              ]
            : "drop-shadow(0 0 10px rgba(201, 162, 255, 0.85))",
        }}
        transition={
          idle
            ? {
                opacity: { duration: 0 },
                scale: { duration: 3.2, repeat: Infinity, ease: "easeInOut" },
                filter: idleGlow
                  ? { duration: 3.2, repeat: Infinity, ease: "easeInOut" }
                  : { duration: 0 },
              }
            : {
                opacity: {
                  duration: reduceMotion ? 0 : ICON_FADE_MS / 1000,
                  delay: reduceMotion ? 0 : (STARS_LANDED_MS - SCATTER_HOLD_MS + ICON_DELAY_MS) / 1000,
                },
                scale: {
                  duration: reduceMotion ? 0 : ICON_FADE_MS / 1000,
                  delay: reduceMotion ? 0 : (STARS_LANDED_MS - SCATTER_HOLD_MS + ICON_DELAY_MS) / 1000,
                },
              }
        }
      >
        <Image src={journeyIcon} alt="" fill sizes="40px" className="object-contain" />
      </motion.div>
    </motion.div>
  );
}
