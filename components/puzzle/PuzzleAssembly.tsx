"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Starfield } from "@/components/effects/Starfield";
import { TOTAL_PIECES } from "./PuzzleGrid";
import { useIsMobile } from "@/lib/hooks/useIsMobile";
import { useCoverFit, type CoverFit } from "@/lib/hooks/useCoverFit";

const COLUMNS = 5;
const ROWS = 4;

const INTRO_MS = 900;
const FLIGHT_STAGGER_MS = 85;
const FLIGHT_DURATION_MS = 1500;
const BREATHE_MS = 700;
const MERGE_MS = 900;
const CRACK_MS = 1900;
const SETTLE_MS = 400;

// Ordem de chegada embaralhada (fixa, não aleatória) para as peças não
// pousarem em varredura mecânica da esquerda para a direita.
const ARRIVAL_ORDER = [
  11, 3, 17, 0, 8, 14, 2, 19, 6, 10, 15, 1, 9, 18, 4, 12, 7, 16, 5, 13,
];
const ARRIVAL_RANK = ARRIVAL_ORDER.reduce<number[]>((ranks, pieceIndex, rank) => {
  ranks[pieceIndex] = rank;
  return ranks;
}, []);

const DIRECTIONS = ["top", "right", "bottom", "left"] as const;

// Pontos da fresta compartilhada entre as duas metades de TornPhoto — a
// "rachadura" é literalmente essa mesma linha, só que desenhada aqui.
const CRACK_POINTS: [number, number][] = [
  [52, 0],
  [48, 8],
  [55, 18],
  [46, 30],
  [53, 42],
  [45, 55],
  [52, 68],
  [47, 82],
  [54, 92],
  [50, 100],
];
const CRACK_PATH = `M${CRACK_POINTS.map(([x, y]) => `${x},${y}`).join(" L")}`;

type Phase = "intro" | "flying" | "landed" | "merging" | "crack" | "settle";

type PieceSpec = {
  col: number;
  row: number;
  delayMs: number;
  fromX: string;
  fromY: string;
  overshootX: string;
  overshootY: string;
  rotateFrom: number;
  rotateMid: number;
};

function buildPieceSpecs(): PieceSpec[] {
  return Array.from({ length: TOTAL_PIECES }, (_, index) => {
    const col = index % COLUMNS;
    const row = Math.floor(index / COLUMNS);
    const dir = DIRECTIONS[index % DIRECTIONS.length];
    const distance = 46 + ((index * 13) % 18);
    const jitter = ((index * 29) % 14) - 7;

    const byDir: Record<(typeof DIRECTIONS)[number], Pick<PieceSpec, "fromX" | "fromY" | "overshootX" | "overshootY">> = {
      top: { fromX: `${jitter}vw`, fromY: `-${distance}vh`, overshootX: `${jitter * 0.3}vw`, overshootY: "4vh" },
      bottom: { fromX: `${jitter}vw`, fromY: `${distance}vh`, overshootX: `${jitter * 0.3}vw`, overshootY: "-4vh" },
      left: { fromX: `-${distance}vw`, fromY: `${jitter}vh`, overshootX: "4vw", overshootY: `${jitter * 0.3}vh` },
      right: { fromX: `${distance}vw`, fromY: `${jitter}vh`, overshootX: "-4vw", overshootY: `${jitter * 0.3}vh` },
    };

    return {
      col,
      row,
      delayMs: ARRIVAL_RANK[index] * FLIGHT_STAGGER_MS,
      rotateFrom: ((index * 47) % 50) - 25,
      rotateMid: ((index * 47) % 50) / 6 - 4,
      ...byDir[dir],
    };
  });
}

type PuzzlePieceFlyProps = {
  spec: PieceSpec;
  imageSrc: string;
  flying: boolean;
  fit: CoverFit;
  isMobile: boolean;
};

function PuzzlePieceFly({ spec, imageSrc, flying, fit, isMobile }: PuzzlePieceFlyProps) {
  // Mesmo recorte "cover" (sem esticar a foto) de useCoverFit, só que
  // fatiado por peça: cada peça enxerga a mesma imagem-conceito inteira
  // (scaledWidth x scaledHeight) e só desloca o fundo pela sua própria
  // posição na grade — como uma janela sobre um pôster maior.
  const pieceWidth = fit.frameWidth / COLUMNS;
  const pieceHeight = fit.frameHeight / ROWS;
  const backgroundSize = fit.ready
    ? `${fit.scaledWidth}px ${fit.scaledHeight}px`
    : `${COLUMNS * 100}% ${ROWS * 100}%`;
  const backgroundPosition = fit.ready
    ? `${fit.offsetX - spec.col * pieceWidth}px ${fit.offsetY - spec.row * pieceHeight}px`
    : `${(spec.col * 100) / (COLUMNS - 1)}% ${(spec.row * 100) / (ROWS - 1)}%`;

  // Memoizado por peça: mantém a mesma referência de alvo entre os
  // re-renders de "landed"/"merging" (flying continua true), evitando que
  // o framer-motion reavalie a animação de 20 peças à toa a cada troca de
  // fase da sequência.
  const flightTarget = useMemo(
    () =>
      flying
        ? {
            x: [spec.fromX, spec.overshootX, "0vw"],
            y: [spec.fromY, spec.overshootY, "0vh"],
            rotate: [spec.rotateFrom, spec.rotateMid, 0],
            scale: [0.82, 1.05, 1],
            opacity: [0, 1, 1],
          }
        : undefined,
    [flying, spec]
  );

  return (
    <div
      className="absolute p-[3px]"
      style={{
        left: `${(spec.col * 100) / COLUMNS}%`,
        top: `${(spec.row * 100) / ROWS}%`,
        width: `${100 / COLUMNS}%`,
        height: `${100 / ROWS}%`,
      }}
    >
      <motion.div
        className="relative h-full w-full"
        initial={{
          x: spec.fromX,
          y: spec.fromY,
          rotate: spec.rotateFrom,
          scale: 0.82,
          opacity: 0,
        }}
        animate={flightTarget}
        transition={{
          duration: FLIGHT_DURATION_MS / 1000,
          delay: spec.delayMs / 1000,
          times: [0, 0.78, 1],
          ease: ["easeIn", "easeOut"],
        }}
      >
        <div
          className={`absolute -inset-1 rounded-[10px] bg-lilac/40 transition-opacity duration-500 ${isMobile ? "" : "blur-md"}`}
          style={{ opacity: flying ? 0.15 : 0 }}
        />
        <div
          className="relative h-full w-full overflow-hidden rounded-[7px] border border-white/15"
          style={{
            backgroundImage: `url(${imageSrc})`,
            backgroundSize,
            backgroundPosition,
            boxShadow: "0 10px 22px -10px rgba(0,0,0,0.7), inset 0 0 0 1px rgba(255,255,255,0.05)",
          }}
        >
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.14]"
            style={{
              background: "linear-gradient(125deg, #FFF9EF 0%, transparent 40%)",
            }}
          />
        </div>
      </motion.div>
    </div>
  );
}

type PuzzleAssemblyProps = {
  imageSrc: string;
  onComplete: () => void;
};

/**
 * Sequência cinematográfica só visual, entre o fim do Capítulo 5 e a
 * revelação normal da fotografia final: nenhum estado de progresso,
 * peça, capítulo ou API é lido/alterado aqui — só reconstrói, na tela,
 * a mesma imagem final que a experiência já ia mostrar.
 */
export function PuzzleAssembly({ imageSrc, onComplete }: PuzzleAssemblyProps) {
  const reduceMotion = useReducedMotion();
  const isMobile = useIsMobile();
  const [phase, setPhase] = useState<Phase>("intro");
  const pieces = useMemo(() => buildPieceSpecs(), []);
  const frameRef = useRef<HTMLDivElement>(null);
  const fit = useCoverFit(frameRef, imageSrc);

  useEffect(() => {
    if (reduceMotion) {
      onComplete();
      return;
    }

    const flyingTotalMs = ARRIVAL_ORDER.length * FLIGHT_STAGGER_MS + FLIGHT_DURATION_MS;
    const timeouts: ReturnType<typeof setTimeout>[] = [];
    let elapsed = INTRO_MS;

    const schedule = (phaseName: Phase, afterMs: number) => {
      elapsed += afterMs;
      timeouts.push(setTimeout(() => setPhase(phaseName), elapsed));
    };

    timeouts.push(setTimeout(() => setPhase("flying"), INTRO_MS));
    schedule("landed", flyingTotalMs);
    schedule("merging", BREATHE_MS);
    schedule("crack", MERGE_MS);
    schedule("settle", CRACK_MS);
    timeouts.push(setTimeout(onComplete, elapsed + SETTLE_MS));

    return () => timeouts.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduceMotion]);

  if (reduceMotion) return null;

  const isFlying = phase === "flying" || phase === "landed" || phase === "merging";
  const gridVisible = phase !== "merging" && phase !== "crack" && phase !== "settle";
  const flatVisible = phase === "merging" || phase === "crack" || phase === "settle";
  const breathing = phase === "landed";
  const crackDrawing = phase === "crack" || phase === "settle";

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.6, ease: "easeInOut" } }}
      className="relative flex w-full flex-1 flex-col items-center justify-center gap-8 overflow-hidden rounded-3xl"
    >
      {/* 20 peças já voam ao mesmo tempo nesta cena — no celular, dispensa o
          fundo de estrelas concorrente para sobrar GPU para as peças. */}
      {!isMobile && <Starfield />}

      <motion.div
        className="pointer-events-none absolute inset-0 bg-night"
        initial={{ opacity: 0 }}
        animate={{ opacity: phase === "intro" ? 0.85 : 0.55 }}
        transition={{ duration: 0.9, ease: "easeInOut" }}
      />

      <motion.div
        className={`pointer-events-none absolute rounded-full bg-lilac/25 ${
          isMobile ? "h-1/2 w-1/2 blur-2xl" : "h-[70%] w-[70%] blur-3xl"
        }`}
        initial={{ opacity: 0, scale: 0.85 }}
        animate={{
          opacity: breathing ? 0.55 : crackDrawing ? 0.3 : 0.15,
          scale: breathing ? 1.08 : 1,
        }}
        transition={{ duration: breathing ? 0.7 : 0.9, ease: "easeInOut" }}
      />

      <motion.div
        className="relative w-full max-w-md rounded-[28px] p-[1.5px]"
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: breathing ? 1.012 : 1 }}
        transition={{ duration: breathing ? 0.7 : 0.9, ease: "easeInOut" }}
        style={{
          background:
            "linear-gradient(135deg, rgba(216,213,223,0.55), rgba(201,162,255,0.6), rgba(174,184,255,0.5))",
          boxShadow: "0 25px 60px -20px rgba(0,0,0,0.65)",
        }}
      >
        <div
          ref={frameRef}
          className={`relative aspect-[5/4] overflow-hidden rounded-[27px] bg-deep-purple/40 ${
            isMobile ? "" : "backdrop-blur-md"
          }`}
          style={{
            boxShadow:
              "inset 0 1px 24px rgba(201,162,255,0.14), inset 0 0 0 1px rgba(255,255,255,0.04)",
          }}
        >
          <motion.div
            className="absolute inset-0"
            animate={{ opacity: gridVisible ? 1 : 0 }}
            transition={{ duration: MERGE_MS / 1000, ease: "easeInOut" }}
          >
            {pieces.map((spec, index) => (
              <PuzzlePieceFly key={index} spec={spec} imageSrc={imageSrc} flying={isFlying} fit={fit} isMobile={isMobile} />
            ))}
          </motion.div>

          <motion.div
            className="absolute inset-0"
            style={{ backgroundImage: `url(${imageSrc})`, backgroundSize: "cover" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: flatVisible ? 1 : 0 }}
            transition={{ duration: MERGE_MS / 1000, ease: "easeInOut" }}
          />

          <svg
            className="absolute inset-0 h-full w-full"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden
          >
            <motion.path
              d={CRACK_PATH}
              fill="none"
              stroke="rgba(20,16,24,0.9)"
              strokeWidth={0.5}
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{
                pathLength: crackDrawing ? 1 : 0,
                opacity: crackDrawing ? 1 : 0,
              }}
              transition={{ duration: CRACK_MS / 1000, ease: "easeInOut" }}
            />
          </svg>
        </div>
      </motion.div>
    </motion.div>
  );
}
