"use client";

import { useIsMobile } from "@/lib/hooks/useIsMobile";
import { useSiteSettings } from "@/components/settings/SiteSettingsContext";

/**
 * Manchas de nebulosa: grandes, muito desfocadas, deslocamento lentíssimo.
 * Posições e cores fixas (sem aleatoriedade) para casar com o SSR.
 */
const CLOUDS = [
  { top: "-10%", left: "-8%", size: 620, color: "rgba(201,162,255,0.16)", duration: 26 },
  { top: "8%", left: "60%", size: 520, color: "rgba(174,184,255,0.14)", duration: 32 },
  { top: "58%", left: "-12%", size: 560, color: "rgba(114,72,178,0.20)", duration: 30 },
  { top: "62%", left: "58%", size: 640, color: "rgba(203,184,255,0.12)", duration: 28 },
];

type NebulaLayerProps = {
  className?: string;
};

export function NebulaLayer({ className = "" }: NebulaLayerProps) {
  const isMobile = useIsMobile();
  const settings = useSiteSettings();

  // No celular, cada nuvem é um círculo enorme com blur pesado (blur-3xl) se
  // deslocando — recalcular esse blur a cada frame é a coisa mais cara desta
  // tela. Reduz para 2 nuvens menores, sem deslocamento (só respiração de
  // opacidade, que é barata mesmo com blur) e com um blur mais leve. Por
  // cima disso, a densidade escolhida em Configurações > Aparência reduz
  // (ou remove) ainda mais.
  const mobileReduced = isMobile ? CLOUDS.slice(0, 2) : CLOUDS;
  const clouds =
    settings.particlesEnabled && settings.animationsEnabled
      ? mobileReduced.slice(
          0,
          Math.max(0, Math.round(mobileReduced.length * settings.particleDensity))
        )
      : [];

  return (
    <div className={`absolute inset-0 overflow-hidden ${className}`} aria-hidden>
      {/* CSS puro (ver globals.css: nebula-drift/nebula-breathe) em vez de
          framer-motion — a GPU anima sozinha, e "reduzir movimento" zera a
          animação sozinho (regra global no topo do CSS). */}
      {clouds.map((cloud, index) => (
        <div
          key={index}
          className={`absolute rounded-full ${isMobile ? "blur-2xl" : "blur-3xl"}`}
          style={{
            top: cloud.top,
            left: cloud.left,
            width: isMobile ? cloud.size * 0.7 : cloud.size,
            height: isMobile ? cloud.size * 0.7 : cloud.size,
            background: `radial-gradient(circle, ${cloud.color} 0%, transparent 70%)`,
            opacity: settings.glowIntensity,
            animationName: isMobile ? "nebula-breathe" : "nebula-drift",
            animationDuration: `${cloud.duration}s`,
            animationDelay: `${index * 1.5}s`,
            animationTimingFunction: "ease-in-out",
            animationIterationCount: "infinite",
          }}
        />
      ))}
    </div>
  );
}
