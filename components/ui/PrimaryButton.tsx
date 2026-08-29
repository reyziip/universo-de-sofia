"use client";

import { ButtonHTMLAttributes } from "react";
import { motion } from "framer-motion";

type PrimaryButtonProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "onAnimationStart" | "onAnimationEnd" | "onAnimationIteration" | "onDrag" | "onDragStart" | "onDragEnd"
> & {
  children: React.ReactNode;
};

/**
 * CTA cinematográfico da experiência de abertura: gradiente lilás, glow
 * suave e um brilho que percorre o botão no hover. Separado do Button.tsx
 * genérico para não afetar os botões do restante do site.
 */
export function PrimaryButton({ children, className = "", ...props }: PrimaryButtonProps) {
  return (
    <motion.button
      type="button"
      whileHover={props.disabled ? undefined : { scale: 1.03 }}
      whileTap={props.disabled ? undefined : { scale: 0.98 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className={`group relative inline-flex min-h-[52px] items-center justify-center overflow-hidden rounded-full px-10 py-3.5 font-manrope text-base font-medium text-void ${className}`}
      style={{
        background: "linear-gradient(135deg, #d9c4ff 0%, #c9a2ff 45%, #aeb8ff 100%)",
        boxShadow: "0 0 30px -4px rgba(201,162,255,0.65), 0 8px 24px -8px rgba(0,0,0,0.6)",
      }}
      {...props}
    >
      <span className="relative z-10">{children}</span>
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 -translate-x-full opacity-0 transition-all duration-700 ease-out group-hover:translate-x-full group-hover:opacity-100"
        style={{
          background:
            "linear-gradient(115deg, transparent 30%, rgba(255,255,255,0.55) 50%, transparent 70%)",
        }}
      />
    </motion.button>
  );
}
