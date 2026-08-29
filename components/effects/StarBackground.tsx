"use client";

import { PointerEvent } from "react";
import { motion, useMotionValue, useSpring, useReducedMotion } from "framer-motion";
import { NebulaLayer } from "./NebulaLayer";
import { AnimatedParticles } from "./AnimatedParticles";
import { useIsMobile } from "@/lib/hooks/useIsMobile";
import { useSiteSettings } from "@/components/settings/SiteSettingsContext";
import { applyDensity } from "@/lib/settings/applyDensity";

/**
 * Estrelas pequenas e densas (camada próxima) — posições fixas para não
 * divergir entre servidor e cliente.
 */
const SMALL_STARS = [
  { top: "4%", left: "8%" }, { top: "9%", left: "22%" }, { top: "3%", left: "38%" },
  { top: "12%", left: "52%" }, { top: "6%", left: "68%" }, { top: "15%", left: "82%" },
  { top: "8%", left: "94%" }, { top: "20%", left: "14%" }, { top: "24%", left: "44%" },
  { top: "18%", left: "60%" }, { top: "27%", left: "76%" }, { top: "22%", left: "90%" },
  { top: "32%", left: "6%" }, { top: "36%", left: "30%" }, { top: "30%", left: "48%" },
  { top: "40%", left: "64%" }, { top: "34%", left: "86%" }, { top: "44%", left: "18%" },
  { top: "48%", left: "40%" }, { top: "42%", left: "56%" }, { top: "50%", left: "72%" },
  { top: "46%", left: "96%" }, { top: "56%", left: "10%" }, { top: "60%", left: "26%" },
  { top: "54%", left: "50%" }, { top: "58%", left: "68%" }, { top: "62%", left: "84%" },
  { top: "68%", left: "16%" }, { top: "72%", left: "34%" }, { top: "66%", left: "58%" },
  { top: "76%", left: "74%" }, { top: "70%", left: "92%" }, { top: "82%", left: "6%" },
  { top: "86%", left: "24%" }, { top: "80%", left: "46%" }, { top: "90%", left: "62%" },
  { top: "84%", left: "80%" }, { top: "94%", left: "94%" }, { top: "96%", left: "38%" },
].map((pos, index) => ({
  ...pos,
  size: index % 3 === 0 ? 1.5 : 1,
  duration: 2.4 + (index % 5) * 0.5,
  delay: (index % 7) * 0.35,
}));

/** Estrelas maiores, mais brilhantes, em menor número. */
const BIG_STARS = [
  { top: "10%", left: "16%", size: 3 }, { top: "6%", left: "80%", size: 2.5 },
  { top: "28%", left: "92%", size: 3 }, { top: "38%", left: "8%", size: 2.5 },
  { top: "52%", left: "36%", size: 3 }, { top: "64%", left: "88%", size: 2.5 },
  { top: "78%", left: "20%", size: 3 }, { top: "88%", left: "54%", size: 2.5 },
].map((star, index) => ({ ...star, duration: 3.4 + (index % 4) * 0.6, delay: index * 0.5 }));

type StarBackgroundProps = {
  className?: string;
};

/**
 * Fundo cósmico em tela cheia: gradiente base + nebulosa + duas camadas de
 * estrelas (parallax por ponteiro) + partículas flutuando. Usado como pano
 * de fundo compartilhado pelas telas de abertura (Tela 1 e preparação).
 */
export function StarBackground({ className = "" }: StarBackgroundProps) {
  const reduceMotion = useReducedMotion();
  const isMobile = useIsMobile();
  const settings = useSiteSettings();
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 30, damping: 22 });
  const y = useSpring(rawY, { stiffness: 30, damping: 22 });

  // No celular não há cursor de verdade (o parallax por ponteiro não faz
  // sentido) e a quantidade de estrelas animadas individualmente é reduzida
  // pela metade — GPU de celular sofre com muitas animações simultâneas. Por
  // cima disso, a densidade escolhida em Configurações > Aparência reduz
  // (ou remove) ainda mais.
  const smallStars = applyDensity(SMALL_STARS, isMobile, settings);
  const bigStars = applyDensity(BIG_STARS, isMobile, settings);

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (reduceMotion || isMobile) return;
    const relX = event.clientX / window.innerWidth - 0.5;
    const relY = event.clientY / window.innerHeight - 0.5;
    rawX.set(relX * -16 * settings.parallaxIntensity);
    rawY.set(relY * -12 * settings.parallaxIntensity);
  }

  function handlePointerLeave() {
    rawX.set(0);
    rawY.set(0);
  }

  return (
    <div
      className={`fixed inset-0 -z-10 overflow-hidden ${className}`}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      aria-hidden
    >
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(120% 90% at 50% -10%, var(--mid) 0%, var(--deep) 55%, var(--void) 100%)",
        }}
      />

      <NebulaLayer />

      <motion.div className="absolute inset-0" style={{ x, y }}>
        {/* CSS puro (ver globals.css: twinkle/twinkle-scale) em vez de
            framer-motion: até 46 loops infinitos tocados via JS ao mesmo
            tempo (Tela 1 + preparação) pesavam no celular mesmo já reduzido
            pela metade abaixo. A GPU anima sozinha, e "reduzir movimento"
            zera a animação sozinho (regra global no topo do CSS). */}
        {smallStars.map((star, index) => (
          <span
            key={`small-${index}`}
            className="absolute rounded-full bg-text-warm"
            style={
              {
                top: star.top,
                left: star.left,
                width: star.size,
                height: star.size,
                "--tw-min": 0.1,
                "--tw-max": 0.85,
                animationName: "twinkle",
                animationDuration: `${star.duration}s`,
                animationDelay: `${star.delay}s`,
                animationTimingFunction: "ease-in-out",
                animationIterationCount: "infinite",
              } as React.CSSProperties
            }
          />
        ))}

        {bigStars.map((star, index) => (
          <span
            key={`big-${index}`}
            className="absolute rounded-full bg-text-warm"
            style={
              {
                top: star.top,
                left: star.left,
                width: star.size,
                height: star.size,
                boxShadow: "0 0 6px 1px rgba(248,245,242,0.7)",
                "--tw-min": 0.35,
                "--tw-max": 1,
                "--tw-scale-min": 1,
                "--tw-scale-max": 1.3,
                animationName: "twinkle-scale",
                animationDuration: `${star.duration}s`,
                animationDelay: `${star.delay}s`,
                animationTimingFunction: "ease-in-out",
                animationIterationCount: "infinite",
              } as React.CSSProperties
            }
          />
        ))}
      </motion.div>

      <AnimatedParticles />

      <div
        className="absolute inset-0"
        style={{ background: "radial-gradient(80% 60% at 50% 100%, rgba(8,4,15,0.55) 0%, transparent 60%)" }}
      />
    </div>
  );
}
