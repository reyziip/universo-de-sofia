/**
 * Progresso geral da jornada (não confundir com o indicador de peças do
 * quebra-cabeça, que já existe dentro de cada capítulo). Soma, em ordem,
 * os marcos reais da experiência: 20 perguntas + 5 presentes + NASA +
 * carta final — para dar uma noção honesta de "quanto falta" do início
 * ao fim, em vez de só contar capítulos.
 */

export const TOTAL_JOURNEY_STEPS = 27; // 20 peças + 5 presentes + NASA + carta

export type JourneyMilestone = {
  label: string;
  step: number;
};

export const JOURNEY_MILESTONES: JourneyMilestone[] = [
  { label: "Capítulo 1", step: 5 },
  { label: "Capítulo 2", step: 10 },
  { label: "Capítulo 3", step: 15 },
  { label: "NASA", step: 20 },
  { label: "Capítulo 5", step: 25 },
  { label: "Carta", step: TOTAL_JOURNEY_STEPS },
];

export type JourneyInput = {
  unlockedPiecesCount: number;
  unlockedGifts: number[];
  nasaSelected: boolean;
  finalLetterUnlocked: boolean;
};

export function computeJourneyProgress(input: JourneyInput) {
  const completedSteps =
    input.unlockedPiecesCount +
    [1, 2, 3, 4, 5].filter((giftNumber) => input.unlockedGifts.includes(giftNumber)).length +
    (input.nasaSelected ? 1 : 0) +
    (input.finalLetterUnlocked ? 1 : 0);

  const percent = Math.min(100, Math.round((completedSteps / TOTAL_JOURNEY_STEPS) * 100));

  return { completedSteps, totalSteps: TOTAL_JOURNEY_STEPS, percent };
}

/**
 * JourneyProgressBar só reage a troca de rota. Peças, presentes, a
 * escolha da NASA e a carta são desbloqueados sem navegação (mesma
 * página), então quem desbloqueia algo dispara este evento para a barra
 * buscar o /api/session mais recente na hora, em vez de só na próxima
 * troca de página.
 */
export const JOURNEY_UPDATE_EVENT = "journey-progress:update";

export function notifyJourneyProgress() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(JOURNEY_UPDATE_EVENT));
  }
}
