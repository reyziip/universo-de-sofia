import type { SupabaseClient } from "@supabase/supabase-js";
import { EVENT_TYPES, EVENT_LABELS, type EventType } from "@/lib/tracking/eventTypes";
import {
  computeSessionStatus,
  sessionDurationMs,
  sessionProgressPercent,
  type SessionWithDevice,
} from "./queries";

export type TimelineEntry = {
  id: string;
  type: EventType | string;
  label: string;
  createdAt: string;
  chapterOrderIndex: number | null;
  giftNumber: number | null;
  metadata: Record<string, unknown>;
};

export type QuizAnswerDetail = {
  questionId: string;
  orderIndex: number;
  selectedLabel: string | null;
  isCorrect: boolean;
  attemptedAt: string;
  chapterOrderIndex: number | null;
};

export type GiftDetail = {
  giftNumber: number;
  responsiblePerson: string | null;
  unlocked: boolean;
  attempts: number;
  firstAttemptAt: string | null;
  lastAttemptAt: string | null;
  unlockedAt: string | null;
};

export type ChapterDetail = {
  chapter: number;
  enteredAt: string | null;
  completedAt: string | null;
  durationMs: number | null;
  completed: boolean;
};

export type SessionDetail = {
  found: boolean;
  summary?: {
    sessionId: string;
    visitorId: string;
    createdAt: string;
    lastEventAt: string;
    durationMs: number;
    status: "ativa" | "encerrada" | "abandonada";
    progressPercent: number;
    entryPath: string | null;
  };
  device?: {
    ip: string | null;
    userAgent: string | null;
    deviceType: string;
    os: string | null;
    browser: string | null;
    screenWidth: number | null;
    screenHeight: number | null;
    language: string | null;
    timezone: string | null;
  };
  progress?: {
    currentChapter: number;
    unlockedPiecesCount: number;
    unlockedGiftsCount: number;
    finalPhotoUnlocked: boolean;
    finalLetterUnlocked: boolean;
    nasaSelected: boolean;
    chapters: ChapterDetail[];
  };
  quiz?: {
    answers: QuizAnswerDetail[];
    correctCount: number;
    totalAnswered: number;
  };
  gifts?: GiftDetail[];
  timeline?: TimelineEntry[];
};

const MAX_TIMELINE_EVENTS = 500;

export async function getSessionDetail(
  supabase: SupabaseClient,
  sessionId: string
): Promise<SessionDetail> {
  const { data: deviceRow } = await supabase
    .from("session_devices")
    .select(
      `session_id, visitor_id, ip, user_agent, device_type, os, browser,
       screen_width, screen_height, language, timezone, entry_path,
       last_event_at, ended_at, created_at,
       sessions!inner (
         id, current_chapter, correct_answers, unlocked_pieces, unlocked_gifts,
         helena_unlocked, laura_unlocked, nasa_selected_item_id,
         final_photo_unlocked, final_letter_unlocked, created_at, updated_at
       )`
    )
    .eq("session_id", sessionId)
    .maybeSingle<SessionWithDevice>();

  if (!deviceRow) return { found: false };

  const [{ data: events }, { data: answers }, { data: giftUnlocks }] = await Promise.all([
    supabase
      .from("session_events")
      .select("id, event_type, chapter_order_index, gift_number, metadata, created_at")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: true })
      .limit(MAX_TIMELINE_EVENTS),
    supabase
      .from("answers")
      .select(
        `question_id, selected_option_id, is_correct, attempted_at,
         questions!inner (order_index, options, chapter_id, chapters!inner(order_index))`
      )
      .eq("session_id", sessionId)
      .order("attempted_at", { ascending: true }),
    supabase
      .from("gift_unlocks")
      .select("attempts, unlocked_at, last_attempt_at, gifts!inner(gift_number, responsible_person)")
      .eq("session_id", sessionId),
  ]);

  const timeline: TimelineEntry[] = (events ?? []).map((event) => ({
    id: event.id,
    type: event.event_type,
    label: EVENT_LABELS[event.event_type as EventType] ?? event.event_type,
    createdAt: event.created_at,
    chapterOrderIndex: event.chapter_order_index,
    giftNumber: event.gift_number,
    metadata: (event.metadata as Record<string, unknown>) ?? {},
  }));

  // Tempo aproximado por capítulo: a partir dos eventos CHAPTER_VIEWED
  // (entrada) e CHAPTER_COMPLETED (saída), com o próximo capítulo aberto
  // como fallback de "fim" quando não houve conclusão.
  const chapterEntries = new Map<number, string>();
  const chapterCompletions = new Map<number, string>();
  for (const event of timeline) {
    if (event.type === EVENT_TYPES.CHAPTER_VIEWED && event.chapterOrderIndex != null) {
      if (!chapterEntries.has(event.chapterOrderIndex)) {
        chapterEntries.set(event.chapterOrderIndex, event.createdAt);
      }
    }
    if (event.type === EVENT_TYPES.CHAPTER_COMPLETED && event.chapterOrderIndex != null) {
      chapterCompletions.set(event.chapterOrderIndex, event.createdAt);
    }
  }

  const chapterNumbers = Array.from(chapterEntries.keys()).sort((a, b) => a - b);
  const chapters: ChapterDetail[] = chapterNumbers.map((chapter, index) => {
    const enteredAt = chapterEntries.get(chapter) ?? null;
    const completedAt = chapterCompletions.get(chapter) ?? null;
    const nextChapterEnteredAt = chapterEntries.get(chapterNumbers[index + 1]) ?? null;
    const end = completedAt ?? nextChapterEnteredAt ?? deviceRow.last_event_at;
    const durationMs =
      enteredAt && end ? Math.max(0, new Date(end).getTime() - new Date(enteredAt).getTime()) : null;

    return {
      chapter,
      enteredAt,
      completedAt,
      durationMs,
      completed: Boolean(completedAt) || deviceRow.sessions.current_chapter > chapter,
    };
  });

  type AnswerRow = {
    question_id: string;
    selected_option_id: string;
    is_correct: boolean;
    attempted_at: string;
    questions: {
      order_index: number;
      options: { id: string; label: string }[];
      chapter_id: string;
      chapters: { order_index: number };
    };
  };

  const quizAnswers: QuizAnswerDetail[] = ((answers ?? []) as unknown as AnswerRow[]).map((a) => ({
    questionId: a.question_id,
    orderIndex: a.questions.order_index,
    selectedLabel:
      a.questions.options.find((o) => o.id === a.selected_option_id)?.label ?? null,
    isCorrect: a.is_correct,
    attemptedAt: a.attempted_at,
    chapterOrderIndex: a.questions.chapters?.order_index ?? null,
  }));

  type GiftUnlockRow = {
    attempts: number;
    unlocked_at: string | null;
    last_attempt_at: string | null;
    gifts: { gift_number: number; responsible_person: string | null };
  };

  const firstAttemptByGift = new Map<number, string>();
  for (const event of timeline) {
    if (event.type === EVENT_TYPES.PRESENT_CODE_ATTEMPT && event.giftNumber != null) {
      if (!firstAttemptByGift.has(event.giftNumber)) {
        firstAttemptByGift.set(event.giftNumber, event.createdAt);
      }
    }
  }

  const gifts: GiftDetail[] = ((giftUnlocks ?? []) as unknown as GiftUnlockRow[]).map((g) => ({
    giftNumber: g.gifts.gift_number,
    responsiblePerson: g.gifts.responsible_person,
    unlocked: Boolean(g.unlocked_at),
    attempts: g.attempts,
    firstAttemptAt: firstAttemptByGift.get(g.gifts.gift_number) ?? g.last_attempt_at,
    lastAttemptAt: g.last_attempt_at,
    unlockedAt: g.unlocked_at,
  }));

  const status = computeSessionStatus(deviceRow);

  return {
    found: true,
    summary: {
      sessionId: deviceRow.session_id,
      visitorId: deviceRow.visitor_id,
      createdAt: deviceRow.created_at,
      lastEventAt: deviceRow.last_event_at,
      durationMs: sessionDurationMs(deviceRow),
      status,
      progressPercent: sessionProgressPercent(deviceRow.sessions),
      entryPath: deviceRow.entry_path,
    },
    device: {
      ip: deviceRow.ip,
      userAgent: deviceRow.user_agent,
      deviceType: deviceRow.device_type,
      os: deviceRow.os,
      browser: deviceRow.browser,
      screenWidth: deviceRow.screen_width,
      screenHeight: deviceRow.screen_height,
      language: deviceRow.language,
      timezone: deviceRow.timezone,
    },
    progress: {
      currentChapter: deviceRow.sessions.current_chapter,
      unlockedPiecesCount: deviceRow.sessions.unlocked_pieces.length,
      unlockedGiftsCount: deviceRow.sessions.unlocked_gifts.length,
      finalPhotoUnlocked: deviceRow.sessions.final_photo_unlocked,
      finalLetterUnlocked: deviceRow.sessions.final_letter_unlocked,
      nasaSelected: Boolean(deviceRow.sessions.nasa_selected_item_id),
      chapters,
    },
    quiz: {
      answers: quizAnswers,
      correctCount: quizAnswers.filter((a) => a.isCorrect).length,
      totalAnswered: quizAnswers.length,
    },
    gifts,
    timeline,
  };
}
