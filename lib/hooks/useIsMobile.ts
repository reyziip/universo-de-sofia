"use client";

import { useEffect, useState } from "react";

const MOBILE_QUERY = "(max-width: 767px)";

/**
 * Aparelhos móveis (telas pequenas) costumam ter GPU mais fraca — vários
 * componentes com efeitos pesados (campos de estrelas, blur grande,
 * partículas) usam isto para reduzir quantidade/força do efeito lá, sem
 * mudar nada no desktop. Não é sobre "prefers-reduced-motion" (isso já é
 * tratado à parte via useReducedMotion) — é só sobre o tamanho da tela.
 */
export function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia(MOBILE_QUERY);
    const handleChange = () => setIsMobile(mediaQuery.matches);

    handleChange();
    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  return isMobile;
}
