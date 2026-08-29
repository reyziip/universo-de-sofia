"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { TitleFlourish } from "@/components/effects/TitleFlourish";
import { useSiteSettings } from "@/components/settings/SiteSettingsContext";
import { fetchWithTimeout } from "@/lib/utils/fetchWithTimeout";
import { clearAllChapterCaches } from "@/lib/progress/chapterCache";
import { resetPieceOrder } from "@/lib/progress/pieceOrder";
import { TOTAL_PIECES } from "@/components/puzzle/PuzzleGrid";
import { useExperienceMusic } from "@/components/audio/ExperienceMusicProvider";

type Line = "thanks" | "end";

// Tempo até o botão "Retornar ao início" surgir, contado a partir do
// instante em que a mensagem final aparece — configurável em Configurações
// > Encerramento (padrão: 10s). Para quem prefere menos movimento/espera,
// usa sempre o mesmo piso curto fixo — garantia de acessibilidade, não é
// configurável pelo admin.
const RETURN_BUTTON_DELAY_MS_REDUCED = 3300;

// Poucos pontos de luz espalhados pela tela inteira — posições fixas (não
// aleatórias) para servidor/cliente nunca divergirem, e escassos de
// propósito: aqui é sobre silêncio e espaço negativo, não sobre densidade.
const AMBIENT_STARS = [
  { top: "12%", left: "18%", size: 1.5, duration: 4.2, delay: 0.2 },
  { top: "20%", left: "82%", size: 2, duration: 3.6, delay: 1.4 },
  { top: "78%", left: "12%", size: 2, duration: 4.6, delay: 0.6 },
  { top: "85%", left: "76%", size: 1.5, duration: 3.8, delay: 2 },
  { top: "45%", left: "6%", size: 1.5, duration: 4, delay: 1 },
  { top: "55%", left: "94%", size: 1.5, duration: 3.4, delay: 0.4 },
];

// A "pequena constelação" acima da mensagem: poucos pontos ligados por
// traços quase invisíveis, num arco discreto.
const CONSTELLATION_POINTS: [number, number][] = [
  [8, 28],
  [32, 8],
  [58, 20],
  [84, 6],
  [108, 24],
];
const CONSTELLATION_LINE = CONSTELLATION_POINTS.map(([x, y]) => `${x},${y}`).join(" ");

/**
 * O último suspiro da experiência: as estrelas quase todas se foram, resta
 * só um punhado — e uma frase. Depois de um silêncio longo, surge o único
 * caminho de volta — "Retornar ao início da experiência", que apenas leva
 * à página inicial (a pessoa passa por ela e por "Começar" de novo, como
 * qualquer visita nova). O "Recomeçar" fixo continua acessível por cima,
 * de propósito, como sempre.
 *
 * Renderizado via portal direto no <body>: a transição de página anima
 * a árvore da página com `scale` (transform), o que cria um contexto de
 * empilhamento próprio — sem o portal, esta tela nunca conseguiria ficar
 * por cima da barra de progresso fixa no layout (o botão "Recomeçar" tem
 * z-index ainda maior que esta tela, então continua visível por cima).
 *
 * Só existe depois de uma troca de estágio no cliente (nunca no primeiro
 * render do servidor), então `document.body` já está garantido aqui.
 */
export function FinalWords() {
  const reduceMotion = useReducedMotion();
  const { closingButtonDelaySeconds } = useSiteSettings();
  const { stopExperienceMusic } = useExperienceMusic();
  const [line, setLine] = useState<Line>("thanks");
  const [showReturnButton, setShowReturnButton] = useState(false);
  const [restarting, setRestarting] = useState(false);
  const returnButtonTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setLine("end"), reduceMotion ? 1200 : 3600);
    return () => clearTimeout(timer);
  }, [reduceMotion]);

  // Limpa o timer do botão se a tela for desmontada antes dele disparar.
  useEffect(() => {
    return () => {
      if (returnButtonTimer.current) clearTimeout(returnButtonTimer.current);
    };
  }, []);

  // Disparado quando a mensagem final termina sua própria animação de
  // entrada — só a partir daí (mensagem já visível) conta os ~10s até o
  // botão surgir, em vez de contar desde a troca de estado interna (que
  // acontece um pouco antes, ainda durante a saída da frase anterior). O
  // guard evita reagendar se o handler for chamado mais de uma vez.
  function handleMessageRevealed() {
    if (returnButtonTimer.current) return;
    returnButtonTimer.current = setTimeout(
      () => setShowReturnButton(true),
      reduceMotion ? RETURN_BUTTON_DELAY_MS_REDUCED : closingButtonDelaySeconds * 1000
    );
  }

  // "Retornar ao início da experiência" não é só navegação: a essa altura a
  // jornada inteira já foi concluída, então voltar ao início também zera o
  // progresso (capítulos, peças, presentes, carta) — a próxima vez que essa
  // pessoa (ou a próxima visita no mesmo aparelho) passar por aqui, começa
  // de verdade do zero, com a barra de progresso em 0%.
  async function handleReturnToStart() {
    if (restarting) return;
    setRestarting(true);
    stopExperienceMusic();

    try {
      await fetchWithTimeout("/api/session/restart", { method: "POST" });
    } catch {
      // Sem conexão: segue para o início mesmo assim — a pior consequência
      // é o progresso não zerar desta vez, não impedir a pessoa de sair
      // daqui.
    }

    clearAllChapterCaches();
    resetPieceOrder(TOTAL_PIECES);
    window.location.href = "/";
  }

  return createPortal(
    <motion.div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-night px-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: reduceMotion ? 0.3 : 1.4 }}
    >
      {line === "end" && !reduceMotion && (
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          {AMBIENT_STARS.map((star, index) => (
            <motion.span
              key={index}
              className="absolute rounded-full bg-ivory"
              style={{ top: star.top, left: star.left, width: star.size, height: star.size }}
              initial={{ opacity: 0 }}
              animate={{ opacity: [0.1, 0.7, 0.1] }}
              transition={{
                duration: star.duration,
                repeat: Infinity,
                delay: 0.6 + star.delay,
                ease: "easeInOut",
              }}
            />
          ))}
        </div>
      )}

      <AnimatePresence mode="wait">
        {line === "thanks" ? (
          <motion.p
            key="thanks"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0.3 : 1.6 }}
            className="max-w-md text-center font-display text-2xl text-ivory md:text-3xl"
          >
            Obrigado por viver essa história comigo.
          </motion.p>
        ) : (
          <motion.div
            key="end"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: reduceMotion ? 0.3 : 2 }}
            className="flex flex-col items-center gap-9"
          >
            <motion.svg
              viewBox="0 0 116 34"
              className="h-6 w-28 overflow-visible text-lilac/60"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: reduceMotion ? 0.3 : 1.2, ease: "easeOut" }}
              aria-hidden
            >
              <polyline
                points={CONSTELLATION_LINE}
                fill="none"
                stroke="currentColor"
                strokeWidth={0.5}
                opacity={0.3}
              />
              {CONSTELLATION_POINTS.map(([x, y], index) => (
                <motion.circle
                  key={index}
                  cx={x}
                  cy={y}
                  r={1.6}
                  fill="currentColor"
                  animate={reduceMotion ? undefined : { opacity: [0.4, 1, 0.4] }}
                  transition={{
                    duration: 2.6 + index * 0.3,
                    repeat: Infinity,
                    delay: index * 0.25,
                    ease: "easeInOut",
                  }}
                />
              ))}
            </motion.svg>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: reduceMotion ? 0.3 : 1.8,
                delay: reduceMotion ? 0 : 0.4,
                ease: "easeOut",
              }}
              onAnimationComplete={handleMessageRevealed}
              className="max-w-xs text-center font-display text-2xl leading-relaxed italic text-ivory sm:max-w-md md:text-3xl"
              style={{ textShadow: "0 0 22px rgba(201,162,255,0.35)" }}
            >
              Fim com muito amor e carinho, Álvaro
            </motion.p>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{
                duration: reduceMotion ? 0.3 : 1,
                delay: reduceMotion ? 0 : 2.3,
                ease: "easeOut",
              }}
            >
              <TitleFlourish />
            </motion.div>

            <AnimatePresence>
              {showReturnButton && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: reduceMotion ? 0.3 : 1, ease: "easeOut" }}
                  className="mt-2"
                >
                  <button
                    type="button"
                    onClick={handleReturnToStart}
                    disabled={restarting}
                    className="inline-flex items-center gap-2 rounded-full border border-lilac/30 px-6 py-2.5 font-sans text-sm tracking-wide text-lilac/80 transition duration-150 hover:border-lilac/60 hover:text-lilac active:scale-95 disabled:opacity-60 disabled:active:scale-100"
                  >
                    <span aria-hidden>←</span>
                    {restarting ? "Retornando..." : "Retornar ao início da experiência"}
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>,
    document.body
  );
}
