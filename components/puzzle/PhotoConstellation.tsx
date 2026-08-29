"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { TornPhoto } from "./TornPhoto";
import { CONSTELLATION_PHOTOS } from "@/lib/content/photoConstellation";

const HEAL_DELAY_MS = 300;
const MEMORIES_DELAY_MS = 500;

// 4 variantes de balanço, puramente em CSS (ver globals.css) — reveza
// entre elas por índice, então cada foto "respira" diferente das
// vizinhas sem precisar de uma keyframe única por foto. Amplitude máxima
// de ~9px em qualquer direção (ver SWAY_MARGIN_PX abaixo).
const SWAY_ANIMATIONS = [
  "constellation-sway-a",
  "constellation-sway-b",
  "constellation-sway-c",
  "constellation-sway-d",
];

// Tamanho de cada foto: variado, mas puxado pra baixo de propósito (só
// umas poucas chegam perto do máximo) — fotos menores em relação às
// células da grade é o que garante espaço de verdade entre uma e outra.
const MIN_WIDTH_PX = 22;
const MAX_WIDTH_PX = 72;
const SIZE_SKEW = 1.8;

// Tamanho fixo da caixa que cada foto ocupa no layout (nunca muda) — o
// tamanho de verdade dela (MIN_WIDTH_PX..MAX_WIDTH_PX) vira só um
// transform: scale() em cima dessa caixa. Cobre o maior tamanho possível
// pra nunca cortar a foto (a caixa só encolhe visualmente via scale,
// nunca precisa crescer além disto).
const REFERENCE_BOX_PX = MAX_WIDTH_PX;

// Usada só se o quadro ainda não pôde ser medido de verdade (ver
// measuredFrame no componente) — o overflow-hidden do quadro continua
// sendo o cinto de segurança final de qualquer forma.
const FRAME_FALLBACK_WIDTH_PX = 230;
const FRAME_ASPECT = 0.8; // aspect-[5/4]
const EDGE_PAD_PX = 12; // respiro mínimo até a borda do quadro
const SWAY_MARGIN_PX = 12; // reserva pro balanço contínuo em CSS não raspar na borda

// Respiro mínimo entre células vizinhas da grade: encolhe a área útil de
// cada célula por dentro antes de sortear a posição da foto ali — sem
// isso, duas fotos em células vizinhas podiam nascer coladas uma na
// outra, exatamente o "espalhado" que este espaço extra evita.
const CELL_GAP_PX = 14;

type Photo = {
  left: number; // px, canto superior esquerdo
  top: number; // px
  width: number;
  height: number;
  rotate: number;
  zIndex: number;
};

function shuffledIndices(count: number): number[] {
  const arr = Array.from({ length: count }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Tamanho, rotação E posição de cada foto — tudo sorteado de novo a cada
 * chamada (tanto na primeira vez quanto a cada "bagunçar"): o pedido foi
 * que o toque mude tamanho e posição juntos, suavemente, não só a
 * posição.
 *
 * Espalhamento de verdade: o quadro inteiro é dividido numa grade (uma
 * célula por foto, embaralhada), então cada foto cai numa região distinta
 * — inclusive nos cantos. Um raio-a-partir-do-centro (testado antes) não
 * funciona: como o alcance de cada foto encolhe com o próprio tamanho
 * dela, a média sempre puxava tudo pro meio do quadro, não importa quão
 * perto da borda da "zona segura" ela fosse empurrada. Grade resolve
 * isso, porque a célula em si já cobre canto a canto — e CELL_GAP_PX
 * encolhe a área útil de cada célula por dentro, garantindo respiro até
 * a vizinha.
 *
 * frameW/frameH vêm da medição real do quadro (ver measuredFrame no
 * componente) — calcular em cima de um tamanho fixo assumido fazia a
 * margem de segurança (calibrada pro pior caso, celular bem pequeno)
 * sobrar demais em telas maiores, deixando as fotos "encolhidas" bem
 * mais perto do centro do que o necessário.
 */
function buildPhotoLayout(count: number, frameW: number, frameH: number): Photo[] {
  // cols/rows na mesma proporção do quadro (mais larga que alta), com
  // células suficientes pra cobrir todas as fotos.
  const cols = Math.max(1, Math.round(Math.sqrt(count * (frameW / frameH))));
  const rows = Math.max(1, Math.ceil(count / cols));
  const cellW = frameW / cols;
  const cellH = frameH / rows;
  const cells = shuffledIndices(cols * rows);

  return Array.from({ length: count }, (_, index) => {
    const width = MIN_WIDTH_PX + Math.pow(Math.random(), SIZE_SKEW) * (MAX_WIDTH_PX - MIN_WIDTH_PX);
    const aspect = 0.68 + Math.random() * 0.18;
    const height = Math.round(width * aspect);
    const rotate = (Math.random() - 0.5) * 26; // -13deg..13deg

    const rad = (Math.abs(rotate) * Math.PI) / 180;
    const bboxHalfW = (width * Math.cos(rad) + height * Math.sin(rad)) / 2;
    const bboxHalfH = (height * Math.cos(rad) + width * Math.sin(rad)) / 2;

    const cell = cells[index];
    const col = cell % cols;
    const row = Math.floor(cell / cols);
    const cellLeft = col * cellW + CELL_GAP_PX;
    const cellTop = row * cellH + CELL_GAP_PX;
    const cellRight = (col + 1) * cellW - CELL_GAP_PX;
    const cellBottom = (row + 1) * cellH - CELL_GAP_PX;

    // Sorteia dentro da célula (já encolhida pelo respiro), mas sem
    // deixar a própria foto (do tamanho que for) passar da borda do
    // quadro — se ela for grande demais pra caber inteira na célula,
    // clampa só o suficiente pra caber, sem jogá-la pro centro do quadro.
    const margin = EDGE_PAD_PX + SWAY_MARGIN_PX;
    const frameMinX = bboxHalfW + margin;
    const frameMaxX = frameW - bboxHalfW - margin;
    const frameMinY = bboxHalfH + margin;
    const frameMaxY = frameH - bboxHalfH - margin;

    const cellMinX = Math.min(Math.max(cellLeft, frameMinX), frameMaxX);
    const cellMaxX = Math.max(Math.min(cellRight, frameMaxX), frameMinX);
    const cellMinY = Math.min(Math.max(cellTop, frameMinY), frameMaxY);
    const cellMaxY = Math.max(Math.min(cellBottom, frameMaxY), frameMinY);

    const centerX = cellMinX + Math.random() * Math.max(cellMaxX - cellMinX, 0);
    const centerY = cellMinY + Math.random() * Math.max(cellMaxY - cellMinY, 0);

    return {
      left: centerX - width / 2,
      top: centerY - height / 2,
      width,
      height,
      rotate,
      // Fotos menores ficam por cima — dá uma sensação de profundidade,
      // como estrelas mais perto e mais longe.
      zIndex: Math.round(150 - width),
    };
  });
}

type PhotoConstellationProps = {
  mainImageSrc: string;
};

/**
 * Fecho da jornada, no presente 4: a foto principal sara (mesma rachadura
 * de TornPhoto, agora unida), some em seguida, e as fotos do álbum surgem
 * todas de uma vez flutuando dentro do mesmo quadro — bem espalhadas, uma
 * longe da outra, em tamanhos bem variados. Tocar no quadro sorteia uma
 * posição E um tamanho novos pra cada uma, animando suavemente até lá
 * (mola com um pouco de "quique" na reposição — a sensação de balançar e
 * se esbarrar, não um teleporte instantâneo) — e elas voltam a balançar
 * dali. Recarregar a página sorteia tudo de novo.
 *
 * Otimizado de propósito para celular: só a peça externa de cada foto usa
 * framer-motion, e só quando algo muda de verdade (entrada, clique) — em
 * repouso ela não consome nenhum ciclo de JS. O balanço contínuo (sempre
 * rodando) é CSS puro (ver globals.css), tocado pela própria GPU do
 * navegador sem passar pelo React a cada frame.
 */
export function PhotoConstellation({ mainImageSrc }: PhotoConstellationProps) {
  const reduceMotion = useReducedMotion();
  // Começa sempre igual no servidor e no cliente (reduceMotion só é
  // conhecido depois de montar) — o efeito abaixo, que só roda no
  // cliente, decide o resto. Sem isso, quem usa "reduzir movimento" via
  // SO gera HTML diferente do servidor e o React descarta a hidratação.
  const [healed, setHealed] = useState(false);
  const [showMemories, setShowMemories] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [pulseKey, setPulseKey] = useState(0);

  const frameRef = useRef<HTMLDivElement>(null);
  const [frameSize, setFrameSize] = useState<{ width: number; height: number } | null>(null);

  // Mede o quadro assim que ele existe no DOM — antes das fotos aparecerem
  // (elas só chegam depois de HEAL_DELAY_MS + MEMORIES_DELAY_MS), então dá
  // tempo de sobra sem nenhum flash de posição errada.
  useLayoutEffect(() => {
    const rect = frameRef.current?.getBoundingClientRect();
    if (rect && rect.width > 0) {
      setFrameSize({ width: rect.width, height: rect.height });
    }
  }, []);

  const frameW = frameSize?.width ?? FRAME_FALLBACK_WIDTH_PX;
  const frameH = frameSize?.height ?? FRAME_FALLBACK_WIDTH_PX * FRAME_ASPECT;

  const layout = useMemo(
    () => buildPhotoLayout(CONSTELLATION_PHOTOS.length, frameW, frameH),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refaz na medição real E a cada "bagunçar"
    [frameW, frameH, shuffleSeed]
  );

  useEffect(() => {
    if (reduceMotion) {
      setHealed(true);
      setShowMemories(true);
      return;
    }
    const healTimer = setTimeout(() => setHealed(true), HEAL_DELAY_MS);
    const memoriesTimer = setTimeout(
      () => setShowMemories(true),
      HEAL_DELAY_MS + MEMORIES_DELAY_MS
    );
    return () => {
      clearTimeout(healTimer);
      clearTimeout(memoriesTimer);
    };
  }, [reduceMotion]);

  function handleShuffle() {
    if (!showMemories) return;
    setShuffleSeed((seed) => seed + 1);
    setPulseKey((key) => key + 1);
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <div
        ref={frameRef}
        role={showMemories ? "button" : undefined}
        tabIndex={showMemories ? 0 : undefined}
        onClick={handleShuffle}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") handleShuffle();
        }}
        className={`relative w-full max-w-md aspect-[5/4] overflow-hidden rounded-2xl bg-night ${
          showMemories ? "cursor-pointer" : ""
        }`}
        aria-label={showMemories ? "Bagunçar as fotos flutuantes" : undefined}
      >
        {/* A foto principal sara e depois some — dá lugar ao céu de fotos
            flutuantes, sem ela por trás. */}
        <motion.div
          className="absolute inset-0"
          initial={{ opacity: 1 }}
          animate={{ opacity: showMemories ? 0 : 1 }}
          transition={{ duration: reduceMotion ? 0 : 0.8, ease: "easeInOut" }}
        >
          <TornPhoto imageSrc={mainImageSrc} torn={!healed} />
        </motion.div>

        {showMemories && !reduceMotion && (
          <motion.div
            key={pulseKey}
            className="pointer-events-none absolute inset-0 bg-lilac/20"
            initial={{ opacity: 0.35 }}
            animate={{ opacity: 0 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
          />
        )}

        {showMemories && (
          <div className="pointer-events-none absolute inset-0">
            {CONSTELLATION_PHOTOS.map((src, index) => {
              const photo = layout[index];
              // Caixa de referência com tamanho FIXO (nunca entra no
              // cálculo de layout do navegador) — a posição e o tamanho de
              // verdade de cada foto são só um transform (translate +
              // scale) por cima dela. Igual visualmente a animar
              // left/top/width/height direto, mas MUITO mais barato: um
              // transform é resolvido pela GPU sem recalcular o layout da
              // página a cada quadro — com left/top/width/height, o
              // navegador recalculava o layout inteiro do quadro a cada
              // quadro da animação, para até 12 fotos ao mesmo tempo, o
              // que travava em celulares mais fracos.
              const targetX = photo.left + photo.width / 2 - REFERENCE_BOX_PX / 2;
              const targetY = photo.top + photo.height / 2 - REFERENCE_BOX_PX / 2;
              const targetScaleX = photo.width / REFERENCE_BOX_PX;
              const targetScaleY = photo.height / REFERENCE_BOX_PX;

              return (
                <motion.div
                  key={src}
                  className="absolute"
                  style={{
                    left: 0,
                    top: 0,
                    width: REFERENCE_BOX_PX,
                    height: REFERENCE_BOX_PX,
                    zIndex: photo.zIndex,
                    willChange: "transform",
                  }}
                  initial={{
                    x: targetX,
                    y: targetY,
                    scaleX: targetScaleX,
                    scaleY: targetScaleY,
                    rotate: photo.rotate,
                    opacity: 0,
                    scale: 0.5,
                  }}
                  animate={{
                    x: targetX,
                    y: targetY,
                    scaleX: targetScaleX,
                    scaleY: targetScaleY,
                    rotate: photo.rotate,
                    opacity: 0.96,
                    scale: 1,
                  }}
                  transition={
                    reduceMotion
                      ? { duration: 0 }
                      : {
                          // Mola pouco amortecida de propósito (damping
                          // baixo pro stiffness) na posição/rotação — dá
                          // aquele leve "quique" de balançar e se esbarrar
                          // ao chegar no lugar novo, em vez de simplesmente
                          // desacelerar até parar. O tamanho troca junto,
                          // mas numa curva mais suave/sem quique — "muda de
                          // tamanho de forma suave e bonita", não pulando.
                          x: { type: "spring", stiffness: 190, damping: 14, mass: 0.9 },
                          y: { type: "spring", stiffness: 190, damping: 14, mass: 0.9 },
                          rotate: { type: "spring", stiffness: 190, damping: 14, mass: 0.9 },
                          scaleX: { duration: 0.6, ease: "easeInOut" },
                          scaleY: { duration: 0.6, ease: "easeInOut" },
                          opacity: { duration: 0.8, delay: index * 0.04 },
                          scale: { duration: 0.6, delay: index * 0.04, ease: "easeOut" },
                        }
                  }
                >
                  <div
                    className="h-full w-full overflow-hidden rounded-[8px] border border-white/25"
                    style={{
                      backgroundImage: `url(${src})`,
                      backgroundSize: "cover",
                      backgroundPosition: "center",
                      boxShadow: "0 6px 14px -6px rgba(0,0,0,0.6), 0 0 10px rgba(201,162,255,0.25)",
                      animationName: SWAY_ANIMATIONS[index % SWAY_ANIMATIONS.length],
                      animationDuration: `${5 + (index % 4)}s`,
                      animationDelay: `${(index % 5) * 0.5}s`,
                      animationTimingFunction: "ease-in-out",
                      animationIterationCount: "infinite",
                    }}
                  />
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {showMemories && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="font-sans text-xs text-silver/50"
        >
          toque no quadro para bagunçar as lembranças
        </motion.p>
      )}
    </div>
  );
}
