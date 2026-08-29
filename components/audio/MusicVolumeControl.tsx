"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { useExperienceMusic } from "./ExperienceMusicProvider";

const TRACK_HEIGHT = 84; // px — altura do trilho vertical, popup fechado por padrão

/**
 * Controle de volume da trilha sonora: um botão-ícone discreto empilhado
 * logo acima da engrenagem de "Recomeçar" (mesmo canto, mesmo tamanho,
 * mesmo estilo visual do site), que abre um pequeno trilho vertical ao ser
 * clicado — arrastar (ou clicar num ponto do trilho) ajusta o volume entre
 * 0% e 100%. Fecha sozinho ao clicar fora.
 */
export function MusicVolumeControl() {
  const { volume, setVolume } = useExperienceMusic();
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  useEffect(() => {
    if (!open) return;

    function handlePointerDownOutside(event: PointerEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDownOutside);
    return () => document.removeEventListener("pointerdown", handlePointerDownOutside);
  }, [open]);

  const updateFromClientY = useCallback(
    (clientY: number) => {
      const track = trackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      const ratio = 1 - (clientY - rect.top) / rect.height;
      setVolume(ratio);
    },
    [setVolume]
  );

  function handleTrackPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    draggingRef.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    updateFromClientY(event.clientY);
  }

  function handleTrackPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!draggingRef.current) return;
    updateFromClientY(event.clientY);
  }

  function handleTrackPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    draggingRef.current = false;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // já liberado — sem problema.
    }
  }

  const percent = Math.round(volume * 100);
  const isMuted = percent === 0;

  return (
    <div ref={wrapperRef} className="fixed bottom-12 right-3 z-[110]">
      {open && (
        <div className="absolute bottom-full right-0 mb-2 flex flex-col items-center gap-2 rounded-2xl border border-silver/20 bg-night/90 px-2 py-3 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.6)] backdrop-blur-sm">
          <span className="font-sans text-[10px] tabular-nums text-silver/60">{percent}%</span>

          <div
            ref={trackRef}
            role="slider"
            aria-label="Volume da música"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            aria-orientation="vertical"
            tabIndex={0}
            onPointerDown={handleTrackPointerDown}
            onPointerMove={handleTrackPointerMove}
            onPointerUp={handleTrackPointerUp}
            onKeyDown={(event) => {
              if (event.key === "ArrowUp") setVolume(volume + 0.05);
              if (event.key === "ArrowDown") setVolume(volume - 0.05);
            }}
            className="relative w-1.5 cursor-pointer touch-none rounded-full bg-silver/20"
            style={{ height: TRACK_HEIGHT }}
          >
            <div
              className="absolute bottom-0 left-0 w-full rounded-full bg-lilac"
              style={{ height: `${percent}%` }}
            />
            <div
              className="absolute left-1/2 h-3.5 w-3.5 -translate-x-1/2 rounded-full border border-ivory/70 bg-lilac shadow-[0_0_8px_rgba(201,162,255,0.6)]"
              style={{ bottom: `calc(${percent}% - 7px)` }}
            />
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={isMuted ? "Música silenciada — abrir controle de volume" : "Controle de volume da música"}
        aria-expanded={open}
        className="flex h-7 w-7 items-center justify-center rounded-full border border-silver/20 bg-night/85 text-silver/60 transition duration-150 hover:border-lilac/50 hover:text-lilac active:scale-90"
      >
        <span
          aria-hidden
          className={`text-xs ${isMuted ? "" : "animate-pulse"}`}
          style={{ opacity: isMuted ? 0.5 : 1 }}
        >
          ♪
        </span>
      </button>
    </div>
  );
}
