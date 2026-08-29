import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { createAnonymousSession, requireSession, SESSION_COOKIE_NAME } from "@/lib/session/session";
import { verifyAdminPassword } from "@/lib/session/adminAuth";

/**
 * Reseta o progresso da sessão atual para o estado inicial (capítulo 1 por
 * padrão, ou o capítulo informado em `chapter`) e nenhuma peça/presente
 * desbloqueado. Apaga respostas e tentativas de presente já registradas,
 * para que o quiz possa ser refeito do zero (ou pulando direto para um
 * capítulo, ao testar/revisar a experiência).
 * A sessão continua a mesma (mesmo cookie) — só o progresso é zerado.
 * Exige uma senha fixa para evitar reinícios acidentais.
 */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const password = body?.password;

  if (typeof password !== "string" || !verifyAdminPassword(password)) {
    return NextResponse.json({ error: "Senha incorreta." }, { status: 403 });
  }

  const supabase = createServiceRoleClient();

  // Se o cookie de sessão não existir mais (ou nunca tiver existido nesse
  // aparelho — ex.: celular que perdeu o cookie), cria uma sessão nova em
  // vez de simplesmente falhar: é exatamente o que qualquer outra página
  // do site já faz automaticamente (ver proxy.ts). O cookie é reenviado
  // na resposta abaixo para o aparelho passar a usá-la dali em diante.
  let session = await requireSession(request, supabase);
  let isNewSession = false;

  if (!session) {
    session = await createAnonymousSession(supabase);
    isNewSession = true;
  }

  function withSessionCookie(response: NextResponse): NextResponse {
    if (isNewSession && session) {
      response.cookies.set(SESSION_COOKIE_NAME, session.id, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
      });
    }
    return response;
  }

  let targetChapter = 1;
  let priorChapterIds: string[] = [];

  if (body?.chapter !== undefined) {
    const { data: allChapters } = await supabase
      .from("chapters")
      .select("id, order_index");

    const maxChapter = (allChapters ?? []).reduce(
      (max, c) => Math.max(max, c.order_index),
      1
    );
    const chapter = Number(body.chapter);

    if (!Number.isInteger(chapter) || chapter < 1 || chapter > maxChapter) {
      return withSessionCookie(NextResponse.json({ error: "Capítulo inválido." }, { status: 400 }));
    }

    targetChapter = chapter;
    priorChapterIds = (allChapters ?? [])
      .filter((c) => c.order_index < targetChapter)
      .map((c) => c.id);
  }

  await supabase.from("answers").delete().eq("session_id", session.id);
  await supabase.from("gift_unlocks").delete().eq("session_id", session.id);

  // Ao pular direto para um capítulo, os capítulos anteriores contam como
  // já concluídos: registra suas perguntas como respondidas corretamente e
  // libera as peças do quebra-cabeça correspondentes, para que a barra de
  // progresso e o painel de peças já apareçam atualizados.
  let unlockedPieces: number[] = [];
  let correctAnswers = 0;

  if (priorChapterIds.length > 0) {
    const { data: priorQuestions } = await supabase
      .from("questions")
      .select("id, puzzle_pieces(piece_index)")
      .in("chapter_id", priorChapterIds)
      .returns<{ id: string; puzzle_pieces: { piece_index: number }[] }[]>();

    if (priorQuestions && priorQuestions.length > 0) {
      await supabase.from("answers").insert(
        priorQuestions.map((question) => ({
          session_id: session.id,
          question_id: question.id,
          selected_option_id: "auto",
          is_correct: true,
        }))
      );

      unlockedPieces = priorQuestions
        .flatMap((question) => question.puzzle_pieces.map((p) => p.piece_index))
        .sort((a, b) => a - b);
      correctAnswers = priorQuestions.length;
    }
  }

  const { error } = await supabase
    .from("sessions")
    .update({
      current_chapter: targetChapter,
      correct_answers: correctAnswers,
      unlocked_pieces: unlockedPieces,
      unlocked_gifts: [],
      helena_unlocked: false,
      laura_unlocked: false,
      nasa_selected_item_id: null,
      final_photo_unlocked: false,
      final_letter_unlocked: false,
    })
    .eq("id", session.id);

  if (error) {
    return withSessionCookie(NextResponse.json({ error: "Erro ao resetar progresso." }, { status: 500 }));
  }

  return withSessionCookie(NextResponse.json({ ok: true, currentChapter: targetChapter }));
}
