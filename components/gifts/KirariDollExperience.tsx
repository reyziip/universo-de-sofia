"use client";

import { useState } from "react";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { TitleFlourish } from "@/components/effects/TitleFlourish";
import { useIsMobile } from "@/lib/hooks/useIsMobile";
import { useSiteSettings } from "@/components/settings/SiteSettingsContext";
import { applyDensity } from "@/lib/settings/applyDensity";

// As três fotos da boneca, na ordem em que as setinhas percorrem — o
// ângulo frontal fica no meio, como posição inicial. NUNCA editar/recortar
// esses arquivos: cada um mantém sua proporção original dentro de uma
// moldura quadrada, sem distorcer.
const ANGLE_IMAGES = ["/images/KIRARI2.png", "/images/KIRARI1.png", "/images/KIRARI3.png"];
const FRONTAL_INDEX = 1;
const LAST_INDEX = ANGLE_IMAGES.length - 1;

const AMBIENT_STARS = [
  { top: "10%", left: "16%", size: 1.5, duration: 3.4, delay: 0.1 },
  { top: "18%", left: "82%", size: 2, duration: 3, delay: 0.9 },
  { top: "78%", left: "14%", size: 1.5, duration: 3.8, delay: 0.5 },
  { top: "85%", left: "80%", size: 2, duration: 3.2, delay: 1.3 },
];

/**
 * Presente 5 — Kirari Momobami: uma pequena boneca colecionável cujo ângulo
 * é trocado pelas setinhas dos dois lados (não mais arrastando) — cada
 * clique avança/volta uma das três fotos, com um crossfade suave entre
 * elas via CSS. Sem recortar/alterar as imagens originais.
 */
export function KirariDollExperience() {
  const reduceMotion = useReducedMotion();
  const isMobile = useIsMobile();
  const settings = useSiteSettings();
  const [index, setIndex] = useState(FRONTAL_INDEX);

  const stars = applyDensity(AMBIENT_STARS, isMobile, settings);

  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-6">
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.8, ease: "easeOut" }}
        className="flex flex-col items-center gap-3 text-center"
      >
        <h2
          className="font-display text-3xl italic text-ivory sm:text-4xl"
          style={{ textShadow: "0 0 24px rgba(201,162,255,0.35)" }}
        >
          Kirari Momobami
        </h2>
        <TitleFlourish />
        <p className="font-sans text-sm text-silver/70">Uma pequena companhia para guardar.</p>
      </motion.div>

      <motion.div
        initial={reduceMotion ? false : { opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: reduceMotion ? 0 : 0.9, delay: reduceMotion ? 0 : 0.25, ease: "easeOut" }}
        className="relative flex items-center justify-center gap-3"
      >
        <button
          type="button"
          onClick={() => setIndex((i) => Math.max(0, i - 1))}
          disabled={index === 0}
          aria-label="Ver ângulo anterior"
          className="z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-lilac/30 text-lilac/80 transition duration-150 hover:border-lilac/60 hover:text-lilac active:scale-90 disabled:opacity-30 disabled:active:scale-100"
        >
          ‹
        </button>

        <div className="relative flex items-center justify-center">
          {/* halo suave atrás da boneca */}
          <div
            className={`pointer-events-none absolute h-52 w-52 rounded-full bg-lilac/25 sm:h-60 sm:w-60 ${isMobile ? "blur-2xl" : "blur-3xl"}`}
            style={{ opacity: settings.glowIntensity }}
            aria-hidden
          />

          {/* estrelinhas discretas ao redor */}
          {!reduceMotion && stars.length > 0 && (
            <div className="pointer-events-none absolute inset-0" aria-hidden>
              {stars.map((star, starIndex) => (
                <span
                  key={starIndex}
                  className="absolute rounded-full bg-ivory"
                  style={
                    {
                      top: star.top,
                      left: star.left,
                      width: star.size,
                      height: star.size,
                      "--tw-min": 0.15,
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
            </div>
          )}

          <div className="relative aspect-square w-44 sm:w-52">
            {ANGLE_IMAGES.map((src, imageIndex) => (
              <div
                key={src}
                className="absolute inset-0 transition-opacity ease-out"
                style={{
                  opacity: imageIndex === index ? 1 : 0,
                  transitionDuration: reduceMotion ? "0ms" : "500ms",
                }}
              >
                <Image
                  src={src}
                  alt={imageIndex === FRONTAL_INDEX ? "Kirari Momobami, a boneca do Presente 5" : ""}
                  fill
                  sizes="208px"
                  priority={imageIndex === FRONTAL_INDEX}
                  draggable={false}
                  className="object-contain pointer-events-none"
                />
              </div>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIndex((i) => Math.min(LAST_INDEX, i + 1))}
          disabled={index === LAST_INDEX}
          aria-label="Ver próximo ângulo"
          className="z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-lilac/30 text-lilac/80 transition duration-150 hover:border-lilac/60 hover:text-lilac active:scale-90 disabled:opacity-30 disabled:active:scale-100"
        >
          ›
        </button>
      </motion.div>

      <p className="font-sans text-[11px] tracking-[0.2em] text-lilac/50 uppercase">
        Presente colecionado
      </p>
    </div>
  );
}
