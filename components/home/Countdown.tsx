"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { PARTY_DATE } from "@/lib/content/countdown";

type TimeParts = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
};

type CountdownState =
  | { phase: "before"; parts: TimeParts }
  | { phase: "after"; parts: TimeParts };

function getState(): CountdownState {
  const diff = Date.now() - PARTY_DATE.getTime();

  if (diff < 0) {
    const remaining = -diff;
    return {
      phase: "before",
      parts: {
        days: Math.floor(remaining / (1000 * 60 * 60 * 24)),
        hours: Math.floor((remaining / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((remaining / (1000 * 60)) % 60),
        seconds: Math.floor((remaining / 1000) % 60),
      },
    };
  }

  return {
    phase: "after",
    parts: {
      days: Math.floor(diff / (1000 * 60 * 60 * 24)),
      hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
      minutes: Math.floor((diff / (1000 * 60)) % 60),
      seconds: Math.floor((diff / 1000) % 60),
    },
  };
}

const UNITS: { key: keyof TimeParts; label: string }[] = [
  { key: "days", label: "dias" },
  { key: "hours", label: "horas" },
  { key: "minutes", label: "min" },
  { key: "seconds", label: "seg" },
];

export function Countdown() {
  const [state, setState] = useState<CountdownState>(() => getState());

  useEffect(() => {
    const interval = setInterval(() => setState(getState()), 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, delay: 0.55 }}
      className="mb-10 flex flex-col items-center gap-4"
    >
      <p className="font-manrope text-xs font-light tracking-[0.3em] text-text-lavender/70 uppercase">
        {state.phase === "before" ? "Faltam para o grande dia" : "Vivendo desde o grande dia"}
      </p>
      <div className="flex items-start">
        {UNITS.map(({ key, label }, unitIndex) => (
          <div key={key} className="flex items-start">
            <div className="flex min-w-[3.75rem] flex-col items-center px-2 sm:min-w-[4.5rem] sm:px-3">
              <span
                className="font-playfair text-4xl text-text-warm tabular-nums sm:text-5xl"
                style={{ textShadow: "0 0 22px rgba(201,162,255,0.35)" }}
                suppressHydrationWarning
              >
                {String(state.parts[key]).padStart(2, "0")}
              </span>
              <span className="font-manrope text-[10px] tracking-widest text-text-lavender/60 uppercase">
                {label}
              </span>
            </div>
            {unitIndex < UNITS.length - 1 && (
              <span
                aria-hidden
                className="mt-2 h-8 w-px shrink-0 bg-gradient-to-b from-transparent via-text-lavender/25 to-transparent sm:mt-2.5"
              />
            )}
          </div>
        ))}
      </div>
    </motion.div>
  );
}
