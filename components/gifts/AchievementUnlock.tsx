"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { TitleFlourish } from "@/components/effects/TitleFlourish";
import { useIsMobile } from "@/lib/hooks/useIsMobile";

// Espalhadas em círculo ao redor do ícone — CSS puro (ver globals.css,
// @keyframes burst-particle/burst-flash, já usadas na comemoração dos 20
// cliques do coração escondido): leve mesmo com várias partículas, porque
// quem anima é a GPU direto, sem passar pelo React a cada frame.
const BURST_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

type AchievementUnlockProps = {
  icon: string;
  name: string;
};

/**
 * Recompensa ao entregar o código de um presente, como um "item
 * conquistado" de videogame: ícone estoura na tela com um brilho e uma
 * saraivada de partículas, revelando o nome do item logo abaixo.
 */
export function AchievementUnlock({ icon, name }: AchievementUnlockProps) {
  const reduceMotion = useReducedMotion();
  const isMobile = useIsMobile();
  const [showBurst, setShowBurst] = useState(false);

  useEffect(() => {
    if (reduceMotion) return;
    const timeout = setTimeout(() => setShowBurst(true), 200);
    return () => clearTimeout(timeout);
  }, [reduceMotion]);

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: -12, scale: 0.92 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: reduceMotion ? 0 : 0.5, ease: "easeOut" }}
      className="relative flex w-full max-w-xs flex-col items-center gap-3 rounded-[28px] border border-white/10 bg-deep-purple/50 px-6 py-8"
      style={{ boxShadow: "0 25px 60px -25px rgba(0,0,0,0.7)" }}
    >
      <p className="font-sans text-xs font-medium tracking-[0.3em] uppercase text-periwinkle">
        Conquista desbloqueada
      </p>

      <div className="relative flex h-28 w-28 items-center justify-center">
        <motion.div
          className="absolute inset-0 rounded-full bg-lilac/30 blur-2xl"
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: [0, 0.7, 0.45], scale: [0.6, 1.15, 1] }}
          transition={{ duration: reduceMotion ? 0.3 : 1, ease: "easeOut" }}
        />

        {showBurst && (
          <span
            className="pointer-events-none absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ivory"
            style={
              {
                "--flash-end-scale": 5,
                animationName: "burst-flash",
                animationDuration: "0.5s",
                animationTimingFunction: "ease-out",
                animationFillMode: "both",
              } as React.CSSProperties
            }
          />
        )}

        {showBurst && (
          <span className="pointer-events-none absolute left-1/2 top-1/2 h-0 w-0">
            {BURST_ANGLES.map((angle, i) => {
              const rad = (angle * Math.PI) / 180;
              const distance = 48;
              const dx = Math.cos(rad) * distance;
              const dy = Math.sin(rad) * distance;
              const size = i % 2 === 0 ? 5 : 4;
              return (
                <span
                  key={i}
                  className={`absolute rounded-full ${i % 2 === 0 ? "bg-lilac" : "bg-periwinkle"}`}
                  style={
                    {
                      width: size,
                      height: size,
                      marginLeft: -size / 2,
                      marginTop: -size / 2,
                      boxShadow: "0 0 6px 1px rgba(220,182,213,0.6)",
                      "--burst-x": `${dx}px`,
                      "--burst-y": `${dy}px`,
                      "--burst-end-scale": 0.3,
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
        )}

        <motion.div
          initial={reduceMotion ? false : { scale: 0.4, rotate: -8, opacity: 0 }}
          animate={{ scale: [0.4, 1.12, 1], rotate: [-8, 4, 0], opacity: 1 }}
          transition={{
            duration: reduceMotion ? 0.3 : 0.6,
            delay: reduceMotion ? 0 : 0.15,
            ease: "easeOut",
            times: [0, 0.7, 1],
          }}
          className="relative h-24 w-24"
          style={isMobile ? undefined : { filter: "drop-shadow(0 6px 16px rgba(201,162,255,0.5))" }}
        >
          <Image src={icon} alt="" fill sizes="96px" className="object-contain" />
        </motion.div>
      </div>

      <TitleFlourish />

      <p className="font-display text-2xl italic text-ivory text-center">{name}</p>
      <p className="font-sans text-xs text-silver/60">Novo item guardado na sua coleção</p>
    </motion.div>
  );
}
