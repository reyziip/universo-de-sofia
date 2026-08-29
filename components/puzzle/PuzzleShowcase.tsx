"use client";

import { memo } from "react";
import { Starfield } from "@/components/effects/Starfield";
import { CornerFlower } from "./CornerFlower";
import { PuzzleGrid, TOTAL_PIECES } from "./PuzzleGrid";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { useIsMobile } from "@/lib/hooks/useIsMobile";

type PuzzleShowcaseProps = {
  imageSrc: string;
  unlockedPieces: number[];
};

/**
 * A "peça premium" da experiência: o quebra-cabeça como uma lembrança
 * preciosa, não um componente qualquer. Título, progresso e moldura de
 * vidro/metal ao redor da mesma lógica de peças de sempre.
 *
 * Memoizado: fica dentro de ChapterPage, que troca de estado a cada
 * resposta (contagem de erros, sincronização, revelação...) sem que
 * `imageSrc`/`unlockedPieces` mudem — sem isso, os ~25 elementos do
 * Starfield e as 20 peças do grid re-renderizavam à toa em cada interação
 * do quiz.
 */
function PuzzleShowcaseImpl({ imageSrc, unlockedPieces }: PuzzleShowcaseProps) {
  const isMobile = useIsMobile();

  return (
    <div className="relative w-full max-w-md overflow-hidden rounded-[32px] border border-white/5 px-4 py-7 sm:px-8 sm:py-10">
      <Starfield />

      <CornerFlower className="pointer-events-none absolute left-3 top-3 h-7 w-7 text-periwinkle/60 sm:h-8 sm:w-8" />
      <CornerFlower className="pointer-events-none absolute right-3 top-3 h-7 w-7 -scale-x-100 text-periwinkle/60 sm:h-8 sm:w-8" />
      <CornerFlower className="pointer-events-none absolute bottom-3 left-3 h-7 w-7 -scale-y-100 text-lilac/50 sm:h-8 sm:w-8" />
      <CornerFlower className="pointer-events-none absolute bottom-3 right-3 h-7 w-7 -scale-x-100 -scale-y-100 text-lilac/50 sm:h-8 sm:w-8" />

      <div className="relative flex flex-col items-center gap-6">
        <div className="text-center">
          <p className="font-display text-xl italic text-ivory sm:text-2xl">
            Cada lembrança revela um pedaço da nossa história.
          </p>
          <p className="mt-2 font-sans text-xs tracking-wide text-silver/60 sm:text-sm">
            Responda corretamente para reconstruir o quebra-cabeça.
          </p>
        </div>

        <ProgressBar unlocked={unlockedPieces.length} total={TOTAL_PIECES} />

        <div
          className="relative w-full rounded-[28px] p-[1.5px]"
          style={{
            background:
              "linear-gradient(135deg, rgba(216,213,223,0.55), rgba(201,162,255,0.6), rgba(174,184,255,0.5))",
            boxShadow: "0 25px 60px -20px rgba(0,0,0,0.65)",
          }}
        >
          <div
            className={`relative rounded-[27px] bg-deep-purple/40 p-3 sm:p-4 ${isMobile ? "" : "backdrop-blur-md"}`}
            style={{
              boxShadow:
                "inset 0 1px 24px rgba(201,162,255,0.14), inset 0 0 0 1px rgba(255,255,255,0.04)",
            }}
          >
            <PuzzleGrid imageSrc={imageSrc} unlockedPieces={unlockedPieces} />
          </div>
        </div>
      </div>
    </div>
  );
}

export const PuzzleShowcase = memo(PuzzleShowcaseImpl);
