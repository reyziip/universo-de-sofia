"use client";

import { PointerEvent } from "react";
import { motion, useMotionValue, useSpring, useReducedMotion } from "framer-motion";
import { useIsMobile } from "@/lib/hooks/useIsMobile";
import { useSiteSettings } from "@/components/settings/SiteSettingsContext";
import { applyDensity } from "@/lib/settings/applyDensity";

/**
 * Posições fixas (não aleatórias) para não haver divergência entre o que
 * o servidor renderiza e o que o cliente hidrata. Reutilizado em
 * qualquer tela que precise da mesma atmosfera noturna (quebra-cabeça,
 * preparação, etc.).
 */
const STARS = [
  { top: "8%", left: "12%", size: 2, duration: 3.2, delay: 0 },
  { top: "14%", left: "34%", size: 1.5, duration: 2.6, delay: 0.4 },
  { top: "6%", left: "58%", size: 2, duration: 3.6, delay: 0.8 },
  { top: "12%", left: "78%", size: 1.5, duration: 2.8, delay: 0.2 },
  { top: "22%", left: "92%", size: 2, duration: 3.4, delay: 1.1 },
  { top: "28%", left: "6%", size: 1.5, duration: 3, delay: 0.6 },
  { top: "38%", left: "22%", size: 2, duration: 3.8, delay: 1.4 },
  { top: "34%", left: "46%", size: 1.5, duration: 2.6, delay: 0.3 },
  { top: "44%", left: "68%", size: 2, duration: 3.2, delay: 0.9 },
  { top: "48%", left: "88%", size: 1.5, duration: 2.9, delay: 1.6 },
  { top: "58%", left: "10%", size: 2, duration: 3.6, delay: 0.5 },
  { top: "62%", left: "30%", size: 1.5, duration: 2.7, delay: 1.2 },
  { top: "68%", left: "52%", size: 2, duration: 3.3, delay: 0.1 },
  { top: "72%", left: "74%", size: 1.5, duration: 2.9, delay: 0.7 },
  { top: "78%", left: "94%", size: 2, duration: 3.5, delay: 1.3 },
  { top: "86%", left: "18%", size: 1.5, duration: 2.6, delay: 1.5 },
  { top: "90%", left: "40%", size: 2, duration: 3.1, delay: 0.4 },
  { top: "84%", left: "62%", size: 1.5, duration: 2.8, delay: 1 },
  { top: "92%", left: "82%", size: 2, duration: 3.4, delay: 0.6 },
];

const PARTICLES = [
  { top: "20%", left: "20%", size: 3, duration: 7, delay: 0 },
  { top: "35%", left: "72%", size: 2.5, duration: 8.5, delay: 1.2 },
  { top: "55%", left: "40%", size: 3, duration: 7.8, delay: 2.1 },
  { top: "70%", left: "85%", size: 2.5, duration: 9, delay: 0.6 },
  { top: "80%", left: "28%", size: 3, duration: 8, delay: 1.8 },
  { top: "15%", left: "88%", size: 2.5, duration: 7.4, delay: 2.6 },
];

type StarfieldProps = {
  className?: string;
};

/**
 * Fundo em degradê noturno com estrelas piscando, partículas flutuando,
 * névoa de nebulosa lilás e um leve parallax que segue o ponteiro.
 */
export function Starfield({ className = "" }: StarfieldProps) {
  const reduceMotion = useReducedMotion();
  const isMobile = useIsMobile();
  const settings = useSiteSettings();
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 40, damping: 20 });
  const y = useSpring(rawY, { stiffness: 40, damping: 20 });

  // Este fundo é reaproveitado em várias telas ao mesmo tempo (quebra-cabeça,
  // revelação de memória) — no celular, menos estrelas/partículas animadas e
  // um blur mais leve evitam empilhar custo de GPU entre as instâncias. Por
  // cima disso, a densidade escolhida em Configurações > Aparência reduz
  // (ou remove) ainda mais.
  const stars = applyDensity(STARS, isMobile, settings);
  const particles = applyDensity(PARTICLES, isMobile, settings);

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (reduceMotion || isMobile) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const relX = (event.clientX - rect.left) / rect.width - 0.5;
    const relY = (event.clientY - rect.top) / rect.height - 0.5;
    rawX.set(relX * -12 * settings.parallaxIntensity);
    rawY.set(relY * -10 * settings.parallaxIntensity);
  }

  function handlePointerLeave() {
    rawX.set(0);
    rawY.set(0);
  }

  return (
    <div
      className={`absolute inset-0 overflow-hidden rounded-[inherit] ${className}`}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      aria-hidden
    >
      <div
        className="absolute inset-0"
        style={{
          background: "linear-gradient(180deg, #140B24 0%, #231539 50%, #2C1F46 100%)",
        }}
      />

      <div
        className={`absolute -left-12 bottom-0 h-64 w-64 rounded-full bg-lilac/10 ${isMobile ? "blur-xl" : "blur-3xl"}`}
        style={{ opacity: settings.glowIntensity }}
      />
      <div
        className={`absolute -right-8 -top-8 h-56 w-56 rounded-full bg-periwinkle/10 ${isMobile ? "blur-xl" : "blur-3xl"}`}
        style={{ opacity: settings.glowIntensity }}
      />

      <motion.div className="absolute inset-0" style={{ x, y }}>
        {/* Estrelas e partículas em CSS puro (ver globals.css: twinkle/
            bob-fade) em vez de framer-motion: até ~25 loops infinitos
            tocados via JS por instância desta tela (repetida em todo
            capítulo) pesavam no celular. A GPU anima sozinha, e "reduzir
            movimento" já zera a animação sozinho (regra global no topo do
            CSS), voltando ao estado parado de sempre — sem lógica extra
            aqui. */}
        {stars.map((star, index) => (
          <span
            key={index}
            className="absolute rounded-full bg-ivory"
            style={
              {
                top: star.top,
                left: star.left,
                width: star.size,
                height: star.size,
                "--tw-min": 0.15,
                "--tw-max": 0.9,
                animationName: "twinkle",
                animationDuration: `${star.duration}s`,
                animationDelay: `${star.delay}s`,
                animationTimingFunction: "ease-in-out",
                animationIterationCount: "infinite",
              } as React.CSSProperties
            }
          />
        ))}

        {particles.map((particle, index) => (
          <span
            key={`particle-${index}`}
            className="absolute rounded-full bg-periwinkle/60"
            style={
              {
                top: particle.top,
                left: particle.left,
                width: particle.size,
                height: particle.size,
                "--tw-min": 0.15,
                "--tw-max": 0.55,
                "--bob-y": "-14px",
                animationName: "bob-fade",
                animationDuration: `${particle.duration}s`,
                animationDelay: `${particle.delay}s`,
                animationTimingFunction: "ease-in-out",
                animationIterationCount: "infinite",
              } as React.CSSProperties
            }
          />
        ))}
      </motion.div>
    </div>
  );
}
