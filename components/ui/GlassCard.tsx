"use client";

import { HTMLAttributes } from "react";
import { useIsMobile } from "@/lib/hooks/useIsMobile";

type GlassCardProps = HTMLAttributes<HTMLDivElement> & {
  children: React.ReactNode;
};

/**
 * Cartão glassmorphism reutilizável para a experiência de abertura:
 * borda em degradê lilás sutil + fundo translúcido com blur. No celular o
 * blur é desligado (mesmo padrão já usado em PuzzleAssembly/QuestionCard/
 * ResetPasswordModal/Modal/ImageLightbox) — é a tela que toda visita vê
 * primeiro, e backdrop-blur é um dos efeitos mais caros pra GPU do celular.
 */
export function GlassCard({ children, className = "", ...props }: GlassCardProps) {
  const isMobile = useIsMobile();

  return (
    <div
      className={`relative w-full rounded-[28px] p-[1.5px] ${className}`}
      style={{
        background:
          "linear-gradient(135deg, rgba(248,245,242,0.35), rgba(201,162,255,0.45), rgba(174,184,255,0.35))",
        boxShadow: "0 25px 70px -25px rgba(0,0,0,0.75)",
      }}
      {...props}
    >
      <div
        className={`rounded-[26.5px] bg-mid/50 px-6 py-7 sm:px-8 sm:py-8 ${isMobile ? "" : "backdrop-blur-md"}`}
        style={{
          boxShadow:
            "inset 0 1px 24px rgba(201,162,255,0.12), inset 0 0 0 1px rgba(255,255,255,0.04)",
        }}
      >
        {children}
      </div>
    </div>
  );
}
