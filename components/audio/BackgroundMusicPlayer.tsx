"use client";

import { useEffect, useRef } from "react";
import { useBackgroundMusicUrl, useSiteSettings } from "@/components/settings/SiteSettingsContext";

/**
 * Música de fundo ambiente, opcional (ligada em Configurações > Experiência
 * + a URL já definida em Conteúdo). Navegadores bloqueiam áudio com som
 * antes de qualquer interação do visitante — por isso só chama .play() no
 * primeiro toque/clique real na página, não ao montar. Sem controles
 * visíveis de propósito (é ambiente, não o player por pilar que já existe
 * em /pilares) — volume/fade ficam para uma próxima fase.
 */
export function BackgroundMusicPlayer() {
  const { backgroundMusicEnabled } = useSiteSettings();
  const musicUrl = useBackgroundMusicUrl();
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    if (!backgroundMusicEnabled || !musicUrl) return;

    function startOnFirstInteraction() {
      audioRef.current?.play().catch(() => {
        // navegador ainda bloqueou (ex.: modo economia de dados) — sem
        // controles visíveis, não há nada a fazer além de tentar de novo
        // no próximo toque, o que o listener abaixo já cobre.
      });
    }

    document.addEventListener("pointerdown", startOnFirstInteraction);
    return () => document.removeEventListener("pointerdown", startOnFirstInteraction);
  }, [backgroundMusicEnabled, musicUrl]);

  if (!backgroundMusicEnabled || !musicUrl) return null;

  return <audio ref={audioRef} src={musicUrl} loop preload="none" aria-hidden />;
}
