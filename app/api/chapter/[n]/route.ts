import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { requireSession } from "@/lib/session/session";
import { getMainPhotoUrl } from "@/lib/content/main-photo";
import { shuffleArray } from "@/lib/utils/shuffle";
import { verifyCode } from "@/lib/crypto/code";
import { getVisitorId } from "@/lib/tracking/visitorId";
import { trackEvent, trackEventOnce } from "@/lib/tracking/trackEvent";
import { EVENT_TYPES } from "@/lib/tracking/eventTypes";

/**
 * Retorna o capítulo N e suas perguntas, incluindo qual alternativa é a
 * correta e qual peça ela libera. Isso permite ao cliente validar a
 * resposta e mostrar o resultado na hora, sem outra ida ao servidor —
 * trade-off aceito: quem abrir o DevTools consegue ver as respostas
 * certas com antecedência. Bloqueia acesso a capítulos ainda não
 * alcançados (seção 21: "Prevenção contra pular etapas").
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ n: string }> }
) {
  const { n } = await params;
  const chapterNumber = Number(n);

  if (!Number.isInteger(chapterNumber) || chapterNumber < 1) {
    return NextResponse.json({ error: "Capítulo inválido." }, { status: 400 });
  }

  const supabase = createServiceRoleClient();
  const [session, { data: chapter, error: chapterError }] = await Promise.all([
    requireSession(request, supabase),
    supabase
      .from("chapters")
      .select("id, order_index, title, intro_text, outro_text")
      .eq("order_index", chapterNumber)
      .maybeSingle(),
  ]);

  if (!session) {
    return NextResponse.json({ error: "Sessão não encontrada." }, { status: 401 });
  }

  if (chapterNumber > session.current_chapter) {
    return NextResponse.json(
      { error: "Este capítulo ainda não foi desbloqueado." },
      { status: 403 }
    );
  }

  if (chapterError) {
    return NextResponse.json({ error: "Erro ao carregar capítulo." }, { status: 500 });
  }

  if (!chapter) {
    return NextResponse.json({ error: "Capítulo não encontrado." }, { status: 404 });
  }

  const visitorId = getVisitorId(request);
  void trackEvent(supabase, {
    sessionId: session.id,
    visitorId,
    type: EVENT_TYPES.CHAPTER_VIEWED,
    chapterOrderIndex: chapterNumber,
  });
  if (chapterNumber === 1) {
    void trackEventOnce(supabase, {
      sessionId: session.id,
      visitorId,
      type: EVENT_TYPES.EXPERIENCE_STARTED,
    });
  }

  const { data: questions, error: questionsError } = await supabase
    .from("questions")
    .select("id, order_index, prompt, options, answer_hash, any_answer_correct")
    .eq("chapter_id", chapter.id)
    .order("order_index", { ascending: true });

  if (questionsError) {
    return NextResponse.json({ error: "Erro ao carregar perguntas." }, { status: 500 });
  }

  const questionIds = (questions ?? []).map((q) => q.id);

  const [{ data: answeredRows }, { data: pieces }, mainPhotoUrl] = await Promise.all([
    supabase
      .from("answers")
      .select("question_id")
      .eq("session_id", session.id)
      .eq("is_correct", true)
      .in("question_id", questionIds),
    supabase.from("puzzle_pieces").select("question_id, piece_index").in("question_id", questionIds),
    getMainPhotoUrl(supabase),
  ]);

  const pieceByQuestionId = new Map((pieces ?? []).map((p) => [p.question_id, p.piece_index]));

  // Capítulo 5 vem logo depois da galeria da NASA: a foto do céu que Sofia
  // escolheu vira o plano de fundo desta página (seção 12).
  let nasaBackgroundUrl: string | null = null;
  if (chapterNumber === 5 && session.nasa_selected_item_id) {
    const { data: nasaItem } = await supabase
      .from("nasa_items")
      .select("image_url")
      .eq("id", session.nasa_selected_item_id)
      .maybeSingle();

    nasaBackgroundUrl = nasaItem?.image_url ?? null;
  }

  // Embaralha a ordem das perguntas e das alternativas a cada acesso, para
  // que nem a pergunta nem a posição da resposta certa fiquem sempre no
  // mesmo lugar. Resolve aqui (uma única vez, no servidor) qual alternativa
  // é a certa, para o cliente poder validar a resposta instantaneamente.
  const questionsWithShuffledOptions = shuffleArray(questions ?? []).map((question) => {
    const options = shuffleArray(question.options as { id: string; label: string }[]);
    const correctOption = options.find((option) => verifyCode(option.id, question.answer_hash));

    return {
      id: question.id,
      order_index: question.order_index,
      prompt: question.prompt,
      options,
      correctOptionId: correctOption?.id ?? null,
      anyAnswerCorrect: question.any_answer_correct,
      pieceIndex: pieceByQuestionId.get(question.id) ?? null,
    };
  });

  return NextResponse.json({
    chapter: {
      orderIndex: chapter.order_index,
      title: chapter.title,
      introText: chapter.intro_text,
      outroText: chapter.outro_text,
    },
    questions: questionsWithShuffledOptions,
    answeredQuestionIds: (answeredRows ?? []).map((a) => a.question_id),
    progress: {
      currentChapter: session.current_chapter,
      correctAnswers: session.correct_answers,
      unlockedPieces: session.unlocked_pieces,
    },
    mainPhotoUrl,
    nasaBackgroundUrl,
  });
}
