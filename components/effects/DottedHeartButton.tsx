"use client";

import { motion } from "framer-motion";
import { HEART_PATH } from "@/lib/content/heartPath";

type DottedHeartButtonProps = {
  clicks: number;
  required: number;
  onClick: () => void;
};

const BURST_COLORS = ["bg-rose", "bg-lilac", "bg-ivory"];
const BURST_COUNT = 10;

/**
 * Mini-explosão de partículas a cada clique, um pouco maior/mais viva
 * quanto mais perto do fim — CSS puro (ver globals.css) em vez de
 * framer-motion: até 20 cliques seguidos, cada um remontando 10
 * partículas, é barato assim (a GPU anima sozinha), mas pesava via JS a
 * cada frame quando cada partícula era controlada pelo framer-motion.
 */
function ClickBurst({ clicks, progress }: { clicks: number; progress: number }) {
  const baseAngle = (clicks * 37) % 360;
  const distance = 26 + progress * 22;

  return (
    <span className="pointer-events-none absolute left-1/2 top-1/2 h-0 w-0">
      {Array.from({ length: BURST_COUNT }, (_, i) => {
        const angle = baseAngle + (i * 360) / BURST_COUNT;
        const rad = (angle * Math.PI) / 180;
        const dx = Math.cos(rad) * distance;
        const dy = Math.sin(rad) * distance;
        const size = i % 3 === 0 ? 8 : 6;
        return (
          <span
            key={i}
            className={`absolute rounded-full ${BURST_COLORS[i % BURST_COLORS.length]}`}
            style={
              {
                width: size,
                height: size,
                marginLeft: -size / 2,
                marginTop: -size / 2,
                boxShadow: "0 0 6px 1px rgba(220,182,213,0.7)",
                "--burst-x": `${dx}px`,
                "--burst-y": `${dy}px`,
                "--burst-end-scale": 0.4,
                animationName: "burst-particle",
                animationDuration: "0.7s",
                animationTimingFunction: "ease-out",
                animationFillMode: "both",
              } as React.CSSProperties
            }
          />
        );
      })}
    </span>
  );
}

/**
 * Coração-segredo, canto oposto à engrenagem: contorno pontilhado, sem
 * preenchimento. Cada clique dispara uma explosão de partículas, um brilho
 * e um "pulo" no próprio coração — tudo um pouco mais forte que o clique
 * anterior — além de mostrar a contagem de progresso até os 20 cliques.
 */
export function DottedHeartButton({ clicks, required, onClick }: DottedHeartButtonProps) {
  const progress = Math.min(clicks / required, 1);
  const ambientBlur = 2 + progress * 12;
  const ambientOpacity = 0.15 + progress * 0.55;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Um coração escondido"
      className="fixed bottom-3 left-3 z-[110] flex h-9 w-9 items-center justify-center rounded-full border border-silver/20 bg-night/85 text-silver/50 transition duration-150 hover:border-rose/50 hover:text-rose active:scale-90"
    >
      {clicks > 0 && (
        <motion.span
          key={`count-${clicks}`}
          initial={{ opacity: 0, y: 4, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-rose/30 bg-night/90 px-2.5 py-1 font-sans text-[10px] font-medium tracking-wide text-rose"
        >
          {clicks}/{required}
        </motion.span>
      )}

      <span className="relative flex h-5 w-5 items-center justify-center">
        {/* key força remontar a cada clique — animação CSS só toca de
            novo se o elemento for recriado, diferente do framer-motion,
            que já retocava sozinho quando o alvo mudava. */}
        {clicks > 0 && <ClickBurst key={clicks} clicks={clicks} progress={progress} />}

        {clicks > 0 && (
          <motion.span
            key={`ring-${clicks}`}
            className="pointer-events-none absolute inset-0 rounded-full bg-rose"
            initial={{ opacity: 0.5 + progress * 0.4, scale: 0.4 }}
            animate={{ opacity: 0, scale: 2.4 + progress * 2.2 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
          />
        )}

        <motion.svg
          key={`icon-${clicks}`}
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="2.2 2.4"
          className="relative h-5 w-5 overflow-visible"
          style={{
            filter: `drop-shadow(0 0 ${ambientBlur}px rgba(220,182,213,${ambientOpacity}))`,
          }}
          initial={clicks > 0 ? { scale: 1.5 } : false}
          animate={{ scale: 1 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          aria-hidden="true"
        >
          <path d={HEART_PATH} />
        </motion.svg>
      </span>
    </button>
  );
}
