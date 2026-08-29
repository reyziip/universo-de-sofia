"use client";

import { ButtonHTMLAttributes } from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ghost";
};

export function Button({
  variant = "primary",
  className = "",
  children,
  ...props
}: ButtonProps) {
  // active:scale dá feedback instantâneo ao toque (o :active do CSS não
  // espera o React processar nada) — antes só existia hover:, que não
  // acontece em toque nenhum, então no celular o botão parecia não
  // responder até o clique terminar de processar.
  const base =
    "appearance-none inline-flex items-center justify-center rounded-full px-8 py-3 text-base tracking-wide transition duration-150 min-h-[48px] active:scale-95 disabled:opacity-40 disabled:pointer-events-none disabled:active:scale-100";

  const variants = {
    primary: "bg-lilac text-night hover:bg-periwinkle",
    ghost: "border border-silver/40 text-ivory hover:border-lilac hover:text-lilac",
  };

  return (
    <button className={`${base} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
}
