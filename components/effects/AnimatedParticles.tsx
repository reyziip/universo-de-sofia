"use client";

import { useIsMobile } from "@/lib/hooks/useIsMobile";
import { useSiteSettings } from "@/components/settings/SiteSettingsContext";
import { applyDensity } from "@/lib/settings/applyDensity";

/**
 * Poeira brilhante que sobe lentamente e esmaece, mais alguns brilhos
 * maiores e raros. Posições fixas — mesma razão do NebulaLayer/Starfield:
 * evitar divergência entre SSR e hidratação.
 */
const MOTES = [
  { top: "78%", left: "14%", size: 3, duration: 9, delay: 0 },
  { top: "82%", left: "38%", size: 2, duration: 11, delay: 1.4 },
  { top: "70%", left: "62%", size: 3, duration: 10, delay: 2.8 },
  { top: "88%", left: "80%", size: 2, duration: 12, delay: 0.6 },
  { top: "60%", left: "24%", size: 2, duration: 10.5, delay: 3.6 },
  { top: "92%", left: "56%", size: 3, duration: 9.5, delay: 2 },
  { top: "66%", left: "90%", size: 2, duration: 11.5, delay: 1 },
];

const FLARES = [
  { top: "18%", left: "26%", size: 5, duration: 6, delay: 0.5 },
  { top: "30%", left: "84%", size: 4, duration: 7, delay: 3.2 },
  { top: "50%", left: "10%", size: 4, duration: 6.5, delay: 5.4 },
];

type AnimatedParticlesProps = {
  className?: string;
};

export function AnimatedParticles({ className = "" }: AnimatedParticlesProps) {
  const isMobile = useIsMobile();
  const settings = useSiteSettings();
  const motes = applyDensity(MOTES, isMobile, settings);
  const mobileFlares = isMobile ? FLARES.slice(0, 1) : FLARES;
  const flares =
    settings.particlesEnabled && settings.animationsEnabled
      ? mobileFlares.slice(
          0,
          Math.max(0, Math.round(mobileFlares.length * settings.particleDensity))
        )
      : [];

  return (
    <div className={`absolute inset-0 overflow-hidden ${className}`} aria-hidden>
      {/* CSS puro (ver globals.css: rise-fade/twinkle-scale) em vez de
          framer-motion — a GPU anima sozinha, e "reduzir movimento" zera a
          animação sozinho (regra global no topo do CSS). */}
      {motes.map((mote, index) => (
        <span
          key={`mote-${index}`}
          className="absolute rounded-full bg-text-lavender"
          style={
            {
              top: mote.top,
              left: mote.left,
              width: mote.size,
              height: mote.size,
              "--tw-max": 0.7,
              "--rise-mid": "-60px",
              "--rise-end": "-120px",
              animationName: "rise-fade",
              animationDuration: `${mote.duration}s`,
              animationDelay: `${mote.delay}s`,
              animationTimingFunction: "ease-out",
              animationIterationCount: "infinite",
            } as React.CSSProperties
          }
        />
      ))}

      {flares.map((flare, index) => (
        <span
          key={`flare-${index}`}
          className="absolute rounded-full bg-lilac blur-[2px]"
          style={
            {
              top: flare.top,
              left: flare.left,
              width: flare.size,
              height: flare.size,
              "--tw-min": 0,
              "--tw-max": 0.9 * settings.glowIntensity,
              "--tw-scale-min": 0.6,
              "--tw-scale-max": 1.6,
              animationName: "twinkle-scale",
              animationDuration: `${flare.duration}s`,
              animationDelay: `${flare.delay}s`,
              animationTimingFunction: "ease-in-out",
              animationIterationCount: "infinite",
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
