"use client";

import { memo, useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useIsMobile } from "@/lib/hooks/useIsMobile";
import { useCoverFit } from "@/lib/hooks/useCoverFit";
import { readPieceOrder } from "@/lib/progress/pieceOrder";

const COLUMNS = 5;
const ROWS = 4;
const TOTAL_PIECES = COLUMNS * ROWS;

const BURST_PARTICLES = [
  { angle: 20, distance: 26 },
  { angle: 85, distance: 22 },
  { angle: 140, distance: 28 },
  { angle: 200, distance: 24 },
  { angle: 260, distance: 26 },
  { angle: 320, distance: 22 },
];

type PuzzlePieceProps = {
  isUnlocked: boolean;
  backgroundImage: string;
  backgroundSize: string;
  backgroundPosition: string;
  reduceMotion: boolean;
  isMobile: boolean;
};

const PuzzlePiece = memo(function PuzzlePiece({
  isUnlocked,
  backgroundImage,
  backgroundSize,
  backgroundPosition,
  reduceMotion,
  isMobile,
}: PuzzlePieceProps) {
  const [wasUnlocked, setWasUnlocked] = useState(isUnlocked);
  const [showBurst, setShowBurst] = useState(false);

  if (isUnlocked !== wasUnlocked) {
    setWasUnlocked(isUnlocked);
    if (isUnlocked && !reduceMotion) setShowBurst(true);
  }

  useEffect(() => {
    if (!showBurst) return;
    const timeout = setTimeout(() => setShowBurst(false), 900);
    return () => clearTimeout(timeout);
  }, [showBurst]);

  return (
    <div className="relative overflow-hidden border border-silver/10">
      <motion.div
        className="absolute inset-0"
        style={{ backgroundImage, backgroundSize, backgroundPosition }}
        initial={false}
        animate={{
          opacity: isUnlocked ? 1 : 0,
          scale: isUnlocked ? 1 : 1.08,
        }}
        transition={{ duration: reduceMotion ? 0 : 0.9, ease: "easeOut" }}
      />

      {/* vidro fosco: embaça a foto por baixo enquanto a peça está bloqueada.
          No celular, até 20 dessas peças ficam embaçadas ao mesmo tempo —
          backdrop-blur repetido em tantos elementos pesa muito na GPU, então
          ali usa só a cor semitransparente, sem desfoque de fundo. */}
      <motion.div
        className={`absolute inset-0 bg-deep-purple/55 ${isMobile ? "" : "backdrop-blur-[3px]"}`}
        initial={false}
        animate={{ opacity: isUnlocked ? 0 : 1 }}
        transition={{ duration: reduceMotion ? 0 : 0.7, ease: "easeOut" }}
        style={{ pointerEvents: "none" }}
      >
        {/* textura acetinada */}
        <div
          className="absolute inset-0 opacity-[0.08]"
          style={{
            background:
              "linear-gradient(115deg, transparent 30%, #FFF9EF 48%, transparent 66%)",
          }}
        />

        <motion.div
          className="absolute inset-0 flex items-center justify-center"
          animate={
            reduceMotion || isMobile
              ? undefined
              : { opacity: [0.35, 0.85, 0.35], scale: [0.9, 1.05, 0.9] }
          }
          transition={{ duration: 3.6, repeat: Infinity, ease: "easeInOut" }}
        >
          <span
            className="text-[10px] text-lilac/70"
            style={{ filter: "drop-shadow(0 0 3px rgba(201,162,255,0.6))" }}
          >
            ✦
          </span>
        </motion.div>
      </motion.div>

      {/* flash + partículas ao desbloquear */}
      {showBurst && (
        <motion.div
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 0.9, ease: "easeOut" }}
        >
          <motion.div
            className="absolute inset-0 bg-lilac"
            initial={{ opacity: 0.65 }}
            animate={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          />
          {BURST_PARTICLES.map((particle, i) => {
            const radians = (particle.angle * Math.PI) / 180;
            const dx = Math.cos(radians) * particle.distance;
            const dy = Math.sin(radians) * particle.distance;
            return (
              <motion.span
                key={i}
                className="absolute h-1 w-1 rounded-full bg-ivory"
                initial={{ x: 0, y: 0, opacity: 1 }}
                animate={{ x: dx, y: dy, opacity: 0 }}
                transition={{ duration: 0.8, ease: "easeOut" }}
              />
            );
          })}
        </motion.div>
      )}
    </div>
  );
});

type PuzzleGridProps = {
  imageSrc: string;
  unlockedPieces: number[];
};

export function PuzzleGrid({ imageSrc, unlockedPieces }: PuzzleGridProps) {
  const reduceMotion = Boolean(useReducedMotion());
  const isMobile = useIsMobile();
  const frameRef = useRef<HTMLDivElement>(null);
  const fit = useCoverFit(frameRef, imageSrc);

  // Ordem local (embaralhada a cada "reiniciar", ver ResetPasswordModal) de
  // quais das 20 peças fixas vão sendo reveladas — só a ORDEM de revelação
  // é aleatória por jogada; qual peça mostra qual recorte da foto continua
  // fixo abaixo, senão o quadro completo ficaria embaralhado.
  const [pieceOrder] = useState(() => readPieceOrder(TOTAL_PIECES));
  const revealedCount = Math.min(unlockedPieces.length, TOTAL_PIECES);
  const unlockedSet = useMemo(
    () => new Set(pieceOrder.slice(0, revealedCount)),
    [pieceOrder, revealedCount]
  );

  const pieceWidth = fit.frameWidth / COLUMNS;
  const pieceHeight = fit.frameHeight / ROWS;

  return (
    <div
      ref={frameRef}
      className="grid w-full max-w-md aspect-[5/4] overflow-hidden rounded-2xl"
      style={{
        gridTemplateColumns: `repeat(${COLUMNS}, 1fr)`,
        gridTemplateRows: `repeat(${ROWS}, 1fr)`,
      }}
    >
      {Array.from({ length: TOTAL_PIECES }, (_, index) => {
        const col = index % COLUMNS;
        const row = Math.floor(index / COLUMNS);

        // Enquanto o quadro/imagem ainda não foram medidos, cai de volta no
        // estica-para-caber de sempre (evita mostrar nada); assim que a
        // medição chega, troca para o recorte "cover" — sem esticar a foto.
        const backgroundSize = fit.ready
          ? `${fit.scaledWidth}px ${fit.scaledHeight}px`
          : `${COLUMNS * 100}% ${ROWS * 100}%`;
        const backgroundPosition = fit.ready
          ? `${fit.offsetX - col * pieceWidth}px ${fit.offsetY - row * pieceHeight}px`
          : `${(col * 100) / (COLUMNS - 1)}% ${(row * 100) / (ROWS - 1)}%`;

        return (
          <PuzzlePiece
            key={index}
            isUnlocked={unlockedSet.has(index)}
            reduceMotion={reduceMotion}
            isMobile={isMobile}
            backgroundImage={`url(${imageSrc})`}
            backgroundSize={backgroundSize}
            backgroundPosition={backgroundPosition}
          />
        );
      })}
    </div>
  );
}

export { TOTAL_PIECES };
