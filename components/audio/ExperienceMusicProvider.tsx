"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { MusicVolumeControl } from "./MusicVolumeControl";

/**
 * Trilha sonora da experiência principal (Capítulo 1 em diante).
 *
 * Diferente do BackgroundMusicPlayer (música ambiente opcional, ligada
 * pelo admin e iniciada no primeiro toque em qualquer lugar do site), esta
 * é uma música específica, amarrada a um trecho exato da jornada: começa
 * quando a pessoa clica em "Começar" na tela de preparação (Tela 3) —
 * ainda dentro do mesmo gesto de clique, então o navegador permite o som.
 *
 * Um recarregamento de página (F5) no meio da experiência derruba o áudio
 * e o estado do React junto — isso é uma restrição do próprio navegador
 * (som não pode iniciar sozinho sem gesto do usuário), não tem como
 * contornar. Por isso guardamos em sessionStorage se a pessoa já passou
 * do "Começar" nesta visita; se sim, o primeiro clique em QUALQUER botão
 * do site a partir daí já retoma a música sozinho, sem precisar voltar à
 * tela de preparação.
 *
 * Toca em loop (a tag <audio loop> reinicia sozinha se a música acabar
 * antes do fim da experiência) e só para de vez quando a pessoa clica em
 * "Retornar ao início da experiência", na despedida final.
 *
 * Vive no layout raiz (fora de {children}), então o elemento <audio>
 * nunca desmonta durante a navegação entre capítulos/presentes — client-
 * side routing do Next mantém o mesmo elemento tocando ininterruptamente.
 */

const MUSIC_SRC = encodeURI("/Suki Waterhouse - Good Looking (Lyrics) - BangersOnly (youtube).mp3");
const DEFAULT_VOLUME = 0.55;
const FADE_MS = 1800;
const SESSION_FLAG = "experienceMusicActive";

type ExperienceMusicContextValue = {
  startExperienceMusic: () => void;
  stopExperienceMusic: () => void;
  hasStarted: boolean;
  volume: number;
  setVolume: (value: number) => void;
};

const ExperienceMusicContext = createContext<ExperienceMusicContextValue>({
  startExperienceMusic: () => {},
  stopExperienceMusic: () => {},
  hasStarted: false,
  volume: DEFAULT_VOLUME,
  setVolume: () => {},
});

export function useExperienceMusic(): ExperienceMusicContextValue {
  return useContext(ExperienceMusicContext);
}

export function ExperienceMusicProvider({ children }: { children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const fadeTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastVolumeRef = useRef(DEFAULT_VOLUME);
  const [hasStarted, setHasStarted] = useState(false);
  const [volume, setVolumeState] = useState(DEFAULT_VOLUME);

  const clearFade = useCallback(() => {
    if (fadeTimer.current) {
      clearInterval(fadeTimer.current);
      fadeTimer.current = null;
    }
  }, []);

  const fadeTo = useCallback(
    (target: number, onDone?: () => void) => {
      const audio = audioRef.current;
      if (!audio) return;
      clearFade();

      const steps = 24;
      const stepMs = FADE_MS / steps;
      const start = audio.volume;
      const diff = target - start;
      let step = 0;

      fadeTimer.current = setInterval(() => {
        step += 1;
        const progress = step / steps;
        audio.volume = Math.min(1, Math.max(0, start + diff * progress));
        if (step >= steps) {
          clearFade();
          audio.volume = target;
          onDone?.();
        }
      }, stepMs);
    },
    [clearFade]
  );

  // Chamado a partir de um clique real (botão "Começar", ou — depois de um
  // reload — o primeiro clique em qualquer botão da experiência). Sempre
  // dentro do gesto do usuário, o que satisfaz a política de autoplay com
  // som dos navegadores. Marca a sessão como "dentro da experiência" para
  // sobreviver a um F5.
  const startExperienceMusic = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;

    try {
      sessionStorage.setItem(SESSION_FLAG, "1");
    } catch {
      // sessionStorage indisponível (modo privado restrito, etc.) — a
      // música ainda funciona nesta mesma navegação, só não sobrevive a
      // um reload.
    }

    if (hasStarted) return;

    audio.volume = 0;
    audio
      .play()
      .then(() => {
        setHasStarted(true);
        fadeTo(lastVolumeRef.current);
      })
      .catch(() => {
        // Navegador ainda bloqueou (raro, já que partiu de um clique real)
        // — a próxima interação do usuário tenta de novo.
      });
  }, [fadeTo, hasStarted]);

  const stopExperienceMusic = useCallback(() => {
    const audio = audioRef.current;
    try {
      sessionStorage.removeItem(SESSION_FLAG);
    } catch {
      // ignora — ver comentário acima.
    }
    if (!audio) return;
    fadeTo(0, () => {
      audio.pause();
      audio.currentTime = 0;
      setHasStarted(false);
    });
  }, [fadeTo]);

  // Retomada automática depois de um reload: se a sessão ainda estiver
  // marcada como "dentro da experiência", escuta o primeiro clique em
  // qualquer lugar do site e usa esse gesto para retomar a música.
  useEffect(() => {
    if (hasStarted) return;

    let active = false;
    try {
      active = sessionStorage.getItem(SESSION_FLAG) === "1";
    } catch {
      active = false;
    }
    if (!active) return;

    function resumeOnClick() {
      startExperienceMusic();
    }

    document.addEventListener("click", resumeOnClick);
    return () => document.removeEventListener("click", resumeOnClick);
  }, [hasStarted, startExperienceMusic]);

  // Controle manual de volume (fatiador vertical). Cancela qualquer fade
  // em andamento para não brigar com o arraste do usuário.
  const setVolume = useCallback(
    (value: number) => {
      const clamped = Math.min(1, Math.max(0, value));
      clearFade();
      lastVolumeRef.current = clamped;
      setVolumeState(clamped);
      const audio = audioRef.current;
      if (audio) audio.volume = clamped;
    },
    [clearFade]
  );

  return (
    <ExperienceMusicContext.Provider
      value={{ startExperienceMusic, stopExperienceMusic, hasStarted, volume, setVolume }}
    >
      <audio ref={audioRef} src={MUSIC_SRC} loop preload="none" aria-hidden />
      {hasStarted && <MusicVolumeControl />}
      {children}
    </ExperienceMusicContext.Provider>
  );
}
