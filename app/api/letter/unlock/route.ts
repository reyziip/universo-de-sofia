import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { requireSession } from "@/lib/session/session";
import { verifyCode } from "@/lib/crypto/code";
import { getVisitorId } from "@/lib/tracking/visitorId";
import { trackEvent } from "@/lib/tracking/trackEvent";
import { EVENT_TYPES } from "@/lib/tracking/eventTypes";

/**
 * Valida o código escrito na carta física. Só depois disso a imagem e a
 * transcrição da carta são reveladas (seção 18) — e a sessão é marcada
 * como tendo lido a carta, liberando o encerramento.
 */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const code = body?.code;

  if (typeof code !== "string" || code.trim().length === 0) {
    return NextResponse.json({ error: "Informe um código." }, { status: 400 });
  }

  const supabase = createServiceRoleClient();

  const [session, { data: letter, error }] = await Promise.all([
    requireSession(request, supabase),
    supabase.from("final_letters").select("image_url, transcript, code_hash").maybeSingle(),
  ]);

  if (!session) {
    return NextResponse.json({ error: "Sessão não encontrada." }, { status: 401 });
  }

  if (!session.final_photo_unlocked) {
    return NextResponse.json(
      { error: "A carta ainda não foi desbloqueada." },
      { status: 403 }
    );
  }

  if (error || !letter?.code_hash) {
    return NextResponse.json({ error: "Erro ao validar o código." }, { status: 500 });
  }

  if (session.final_letter_unlocked) {
    return NextResponse.json({
      correct: true,
      imageUrl: letter.image_url,
      transcript: letter.transcript,
    });
  }

  if (!verifyCode(code, letter.code_hash)) {
    void trackEvent(supabase, {
      sessionId: session.id,
      visitorId: getVisitorId(request),
      type: EVENT_TYPES.LETTER_CODE_ATTEMPT,
      metadata: { correct: false },
    });
    return NextResponse.json({ correct: false });
  }

  await supabase.from("sessions").update({ final_letter_unlocked: true }).eq("id", session.id);

  const visitorId = getVisitorId(request);
  void trackEvent(supabase, {
    sessionId: session.id,
    visitorId,
    type: EVENT_TYPES.LETTER_CODE_ATTEMPT,
    metadata: { correct: true },
  });
  void trackEvent(supabase, {
    sessionId: session.id,
    visitorId,
    type: EVENT_TYPES.LETTER_UNLOCKED,
  });

  return NextResponse.json({
    correct: true,
    imageUrl: letter.image_url,
    transcript: letter.transcript,
  });
}
