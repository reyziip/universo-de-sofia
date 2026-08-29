/**
 * Catálogo central dos tipos de evento registrados em `session_events`.
 * Ver ADMIN → Configurações → Sessões. Mantido num só lugar para toda
 * rota de API que chama trackEvent() usar exatamente os mesmos nomes —
 * evita strings soltas divergindo entre arquivos.
 */
export const EVENT_TYPES = {
  SESSION_STARTED: "SESSION_STARTED",
  SESSION_RESUMED: "SESSION_RESUMED",
  SESSION_ENDED: "SESSION_ENDED",
  EXPERIENCE_STARTED: "EXPERIENCE_STARTED",
  CHAPTER_VIEWED: "CHAPTER_VIEWED",
  CHAPTER_COMPLETED: "CHAPTER_COMPLETED",
  QUIZ_ANSWER_SELECTED: "QUIZ_ANSWER_SELECTED",
  PRESENT_CODE_ATTEMPT: "PRESENT_CODE_ATTEMPT",
  PRESENT_UNLOCKED: "PRESENT_UNLOCKED",
  NASA_ITEM_SELECTED: "NASA_ITEM_SELECTED",
  LETTER_CODE_ATTEMPT: "LETTER_CODE_ATTEMPT",
  LETTER_UNLOCKED: "LETTER_UNLOCKED",
} as const;

export type EventType = (typeof EVENT_TYPES)[keyof typeof EVENT_TYPES];

/** Rótulos amigáveis para a timeline do painel (seção 7 do pedido). */
export const EVENT_LABELS: Record<EventType, string> = {
  SESSION_STARTED: "Entrou na experiência",
  SESSION_RESUMED: "Retomou a sessão (cookie perdido)",
  SESSION_ENDED: "Retornou ao início da experiência",
  EXPERIENCE_STARTED: "Iniciou a experiência",
  CHAPTER_VIEWED: "Abriu um capítulo",
  CHAPTER_COMPLETED: "Concluiu um capítulo",
  QUIZ_ANSWER_SELECTED: "Respondeu pergunta do quiz",
  PRESENT_CODE_ATTEMPT: "Tentou desbloquear um presente",
  PRESENT_UNLOCKED: "Presente desbloqueado",
  NASA_ITEM_SELECTED: "Escolheu uma foto na galeria da NASA",
  LETTER_CODE_ATTEMPT: "Tentou desbloquear a carta final",
  LETTER_UNLOCKED: "Carta final desbloqueada",
};
