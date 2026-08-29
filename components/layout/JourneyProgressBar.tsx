"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import journeyIcon from "@/app/icon.png";
import { motion, useReducedMotion } from "framer-motion";
import {
  JOURNEY_MILESTONES,
  JOURNEY_UPDATE_EVENT,
  TOTAL_JOURNEY_STEPS,
  computeJourneyProgress,
} from "@/lib/progress/journey";
import { fetchSessionSnapshot } from "@/lib/utils/fetchSessionSnapshot";

/**
 * Progresso da jornada inteira (não confundir com o indicador de peças
 * dentro de um capítulo): fixo no topo, presente em toda a experiência,
 * some sozinho em /admin e enquanto não existir sessão.
 */
export function JourneyProgressBar() {
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();
  const [percent, setPercent] = useState<number | null>(null);

  const isAdminRoute = pathname?.startsWith("/admin") ?? false;

  useEffect(() => {
    if (isAdminRoute) return;
    let cancelled = false;

    function loadProgress() {
      fetchSessionSnapshot()
        .then(async (res) => {
          if (cancelled || !res.ok) return;
          const body = await res.json();
          const { percent } = computeJourneyProgress({
            unlockedPiecesCount: body.unlockedPieces?.length ?? 0,
            unlockedGifts: body.unlockedGifts ?? [],
            nasaSelected: Boolean(body.nasaSelected),
            finalLetterUnlocked: Boolean(body.finalLetterUnlocked),
          });
          if (!cancelled) setPercent(percent);
        })
        .catch(() => {});
    }

    loadProgress();
    window.addEventListener(JOURNEY_UPDATE_EVENT, loadProgress);

    return () => {
      cancelled = true;
      window.removeEventListener(JOURNEY_UPDATE_EVENT, loadProgress);
    };
    // Só refaz a busca ao cruzar a fronteira admin/site — não a cada troca de
    // página dentro do site, já que o progresso só muda por ações
    // específicas (que disparam JOURNEY_UPDATE_EVENT), não por navegação.
  }, [isAdminRoute]);

  if (isAdminRoute || percent === null) return null;

  return (
    <div className="fixed inset-x-0 top-0 z-40 border-b border-silver/10 bg-night/85">
      <div className="mx-auto flex h-8 max-w-3xl items-center gap-3 px-4">
        <div className="relative h-[3px] flex-1 rounded-full bg-deep-purple/60">
          {/* Preenche via scaleX (GPU/composição) em vez de width (layout) —
              a origem fica presa à esquerda, então só "estica" visualmente,
              igual ao efeito de largura anterior. */}
          <motion.div
            className="h-full w-full rounded-full bg-gradient-to-r from-lilac to-periwinkle"
            style={{ transformOrigin: "left" }}
            initial={false}
            animate={{ scaleX: percent / 100 }}
            transition={{ duration: reduceMotion ? 0 : 0.9, ease: "easeOut" }}
          />

          <motion.div
            className="absolute top-1/2 h-5 w-5 -translate-y-1/2 -translate-x-1/2"
            initial={false}
            animate={{ left: `${percent}%`, opacity: percent > 0 ? 1 : 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.9, ease: "easeOut" }}
          >
            <Image
              src={journeyIcon}
              alt=""
              className="relative h-full w-full object-contain"
              style={{ filter: "drop-shadow(0 0 5px rgba(201, 162, 255, 0.85))" }}
            />
          </motion.div>

          {JOURNEY_MILESTONES.map((milestone) => {
            const atPercent = (milestone.step / TOTAL_JOURNEY_STEPS) * 100;
            const reached = percent >= atPercent - 0.01;
            return (
              <span
                key={milestone.label}
                title={milestone.label}
                className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 block h-1.5 w-1.5 rounded-full border transition-colors duration-500 ${
                  reached ? "border-ivory bg-ivory" : "border-silver/40 bg-night"
                }`}
                style={{ left: `${atPercent}%` }}
              />
            );
          })}
        </div>

        <span className="shrink-0 font-sans text-[10px] tracking-widest text-periwinkle/70 tabular-nums">
          {percent}%
        </span>
      </div>
    </div>
  );
}
