const STORAGE_KEY = "pecasordemcts";

function shuffle(total: number): number[] {
  const order = Array.from({ length: total }, (_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/**
 * Em qual ordem cada uma das peças fixas do quebra-cabeça é revelada
 * conforme as perguntas são respondidas certas — embaralhada uma vez por
 * jogada e guardada aqui, para que cada pergunta acerte um pedaço
 * diferente e imprevisível da imagem, mas sem nunca trocar QUAL peça
 * mostra QUAL recorte da foto (isso fica fixo em PuzzleGrid, senão o
 * quadro final montado ficaria embaralhado). resetPieceOrder gera uma
 * ordem nova a cada "reiniciar" (ver ResetPasswordModal).
 */
export function readPieceOrder(total: number): number[] {
  if (typeof window === "undefined") return Array.from({ length: total }, (_, i) => i);

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as number[]) : null;
    if (
      parsed &&
      parsed.length === total &&
      new Set(parsed).size === total &&
      parsed.every((n) => Number.isInteger(n) && n >= 0 && n < total)
    ) {
      return parsed;
    }
  } catch {
    // localStorage indisponível ou corrompido — gera uma ordem nova abaixo.
  }

  return resetPieceOrder(total);
}

export function resetPieceOrder(total: number): number[] {
  const order = shuffle(total);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(order));
    } catch {
      // localStorage indisponível — a ordem só não persiste entre recarregamentos.
    }
  }
  return order;
}
