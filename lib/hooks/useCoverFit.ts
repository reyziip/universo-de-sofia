"use client";

import { useLayoutEffect, useState, type RefObject } from "react";

export type CoverFit = {
  frameWidth: number;
  frameHeight: number;
  scaledWidth: number;
  scaledHeight: number;
  offsetX: number;
  offsetY: number;
  ready: boolean;
};

const EMPTY: CoverFit = {
  frameWidth: 0,
  frameHeight: 0,
  scaledWidth: 0,
  scaledHeight: 0,
  offsetX: 0,
  offsetY: 0,
  ready: false,
};

/**
 * Mede o quadro (uma vez, ao montar — mesmo padrão de PhotoConstellation)
 * e as dimensões reais da imagem, e calcula o mesmo enquadramento que
 * `background-size: cover` faria: a imagem inteira escalada uniformemente
 * (nunca esticada, nunca distorcida) até cobrir o quadro, centralizada.
 * Usado para recortar peças de um quebra-cabeça sem esticar a foto —
 * cada peça usa os mesmos scaledWidth/scaledHeight (tamanho real,
 * proporcional) e só muda o deslocamento conforme sua posição na grade.
 */
export function useCoverFit(
  frameRef: RefObject<HTMLElement | null>,
  imageSrc: string
): CoverFit {
  const [fit, setFit] = useState<CoverFit>(EMPTY);

  useLayoutEffect(() => {
    let cancelled = false;
    const frame = frameRef.current;
    const rect = frame?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return;

    const img = new window.Image();
    img.onload = () => {
      if (cancelled || !img.naturalWidth || !img.naturalHeight) return;
      const scale = Math.max(
        rect.width / img.naturalWidth,
        rect.height / img.naturalHeight
      );
      const scaledWidth = img.naturalWidth * scale;
      const scaledHeight = img.naturalHeight * scale;
      setFit({
        frameWidth: rect.width,
        frameHeight: rect.height,
        scaledWidth,
        scaledHeight,
        offsetX: (rect.width - scaledWidth) / 2,
        offsetY: (rect.height - scaledHeight) / 2,
        ready: true,
      });
    };
    img.src = imageSrc;

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refaz só se a imagem trocar
  }, [imageSrc]);

  return fit;
}
