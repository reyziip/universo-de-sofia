import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { requireSession } from "@/lib/session/session";
import { verifyCode } from "@/lib/crypto/code";
import { MANY_WRONG_ATTEMPTS_WARNING } from "@/lib/content/quiz-messages";
import { getVisitorId } from "@/lib/tracking/visitorId";
import { trackEvent } from "@/lib/tracking/trackEvent";
import { EVENT_TYPES } from "@/lib/tracking/eventTypes";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const questionId = body?.questionId;
  const optionId = body?.optionId;

  if (typeof questionId !== "string" || typeof optionId !== "string") {
    return NextResponse.json({ error: "Requisição inválida." }, { status: 400 });
  }

  const supabase = createServiceRoleClient();

  const [session, { data: question, error: questionError }] = await Promise.all([
    requireSession(request, supabase),
    supabase
      .from("questions")
      .select("id, answer_hash, any_answer_correct, chapter_id, chapters!inner(order_index)")
      .eq("id", questionId)
      .maybeSingle<{
        id: string;
        answer_hash: string;
        any_answer_correct: boolean;
        chapter_id: string;
        chapters: { order_index: number };
      }>(),
  ]);

  if (!session) {
    return NextResponse.json({ error: "Sessão não encontrada." }, { status: 401 });
  }

  if (questionError || !question) {
    return NextResponse.json({ error: "Pergunta não encontrada." }, { status: 404 });
  }

  if (question.chapters.order_index !== session.current_chapter) {
    return NextResponse.json(
      { error: "Esta pergunta não pertence ao capítulo atual." },
      { status: 403 }
    );
  }

  const { data: previousAnswers } = await supabase
    .from("answers")
    .select("is_correct")
    .eq("session_id", session.id)
    .eq("question_id", questionId);

  const alreadyCorrect = previousAnswers?.some((a) => a.is_correct) ?? false;

  if (alreadyCorrect) {
    return NextResponse.json({
      correct: true,
      unlockedPieces: session.unlocked_pieces,
      currentChapter: session.current_chapter,
      alreadyAnswered: true,
    });
  }

  const isCorrect = question.any_answer_correct || verifyCode(optionId, question.answer_hash);
  const wrongAttempts = previousAnswers?.filter((a) => !a.is_correct).length ?? 0;
  const visitorId = getVisitorId(request);

  const insertAnswer = supabase.from("answers").insert({
    session_id: session.id,
    question_id: questionId,
    selected_option_id: optionId,
    is_correct: isCorrect,
  });

  if (!isCorrect) {
    await insertAnswer;
    void trackEvent(supabase, {
      sessionId: session.id,
      visitorId,
      type: EVENT_TYPES.QUIZ_ANSWER_SELECTED,
      chapterOrderIndex: question.chapters.order_index,
      questionId,
      metadata: { isCorrect: false },
    });
    return NextResponse.json({
      correct: false,
      warning: wrongAttempts + 1 >= 5 ? MANY_WRONG_ATTEMPTS_WARNING : undefined,
    });
  }

  const [, { data: piece }, { count: totalInChapter }, { count: totalChapters }] = await Promise.all([
    insertAnswer,
    supabase
      .from("puzzle_pieces")
      .select("piece_index")
      .eq("question_id", questionId)
      .maybeSingle(),
    supabase
      .from("questions")
      .select("id", { count: "exact", head: true })
      .eq("chapter_id", question.chapter_id),
    supabase.from("chapters").select("id", { count: "exact", head: true }),
  ]);

  const unlockedPieces = piece
    ? Array.from(new Set([...session.unlocked_pieces, piece.piece_index])).sort(
        (a, b) => a - b
      )
    : session.unlocked_pieces;

  const { count: correctInChapter } = await supabase
    .from("answers")
    .select("id, questions!inner(chapter_id)", { count: "exact", head: true })
    .eq("session_id", session.id)
    .eq("is_correct", true)
    .eq("questions.chapter_id", question.chapter_id);

  const chapterJustCompleted =
    totalInChapter != null &&
    correctInChapter != null &&
    correctInChapter >= totalInChapter;

  const nextChapter =
    chapterJustCompleted && totalChapters != null
      ? Math.min(session.current_chapter + 1, totalChapters + 1)
      : session.current_chapter;

  const { error: updateError } = await supabase
    .from("sessions")
    .update({
      correct_answers: session.correct_answers + 1,
      unlocked_pieces: unlockedPieces,
      current_chapter: nextChapter,
    })
    .eq("id", session.id);

  if (updateError) {
    return NextResponse.json({ error: "Erro ao salvar progresso." }, { status: 500 });
  }

  void trackEvent(supabase, {
    sessionId: session.id,
    visitorId,
    type: EVENT_TYPES.QUIZ_ANSWER_SELECTED,
    chapterOrderIndex: question.chapters.order_index,
    questionId,
    metadata: { isCorrect: true },
  });
  if (chapterJustCompleted) {
    void trackEvent(supabase, {
      sessionId: session.id,
      visitorId,
      type: EVENT_TYPES.CHAPTER_COMPLETED,
      chapterOrderIndex: question.chapters.order_index,
    });
  }

  return NextResponse.json({
    correct: true,
    unlockedPieces,
    currentChapter: nextChapter,
    chapterCompleted: chapterJustCompleted,
  });
}
