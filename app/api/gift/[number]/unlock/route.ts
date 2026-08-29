import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { requireSession } from "@/lib/session/session";
import { verifyCode } from "@/lib/crypto/code";
import { getVisitorId } from "@/lib/tracking/visitorId";
import { trackEvent } from "@/lib/tracking/trackEvent";
import { EVENT_TYPES } from "@/lib/tracking/eventTypes";

const MANY_WRONG_ATTEMPTS_WARNING =
  "Respire um pouco e observe novamente o presente.";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ number: string }> }
) {
  const { number } = await params;
  const giftNumber = Number(number);

  if (!Number.isInteger(giftNumber) || giftNumber < 1 || giftNumber > 5) {
    return NextResponse.json({ error: "Presente inválido." }, { status: 400 });
  }

  const body = await request.json().catch(() => null);
  const code = body?.code;

  if (typeof code !== "string" || code.trim().length === 0) {
    return NextResponse.json({ error: "Informe um código." }, { status: 400 });
  }

  const supabase = createServiceRoleClient();

  const [session, { data: gift, error: giftError }] = await Promise.all([
    requireSession(request, supabase),
    supabase
      .from("gifts")
      .select("id, code_hash, unlock_after_chapter, message_after_unlock")
      .eq("gift_number", giftNumber)
      .maybeSingle(),
  ]);

  if (!session) {
    return NextResponse.json({ error: "Sessão não encontrada." }, { status: 401 });
  }

  if (giftError || !gift) {
    return NextResponse.json({ error: "Presente não encontrado." }, { status: 404 });
  }

  if (session.current_chapter <= gift.unlock_after_chapter) {
    return NextResponse.json(
      { error: "Este presente ainda não foi desbloqueado." },
      { status: 403 }
    );
  }

  const { data: existingUnlock } = await supabase
    .from("gift_unlocks")
    .select("id, attempts, unlocked_at")
    .eq("session_id", session.id)
    .eq("gift_id", gift.id)
    .maybeSingle();

  if (existingUnlock?.unlocked_at) {
    return NextResponse.json({
      correct: true,
      alreadyUnlocked: true,
      messageAfterUnlock: gift.message_after_unlock,
    });
  }

  const isCorrect = verifyCode(code, gift.code_hash);
  const previousAttempts = existingUnlock?.attempts ?? 0;
  const now = new Date().toISOString();
  const visitorId = getVisitorId(request);

  if (existingUnlock) {
    await supabase
      .from("gift_unlocks")
      .update({
        attempts: previousAttempts + 1,
        last_attempt_at: now,
        unlocked_at: isCorrect ? now : null,
      })
      .eq("id", existingUnlock.id);
  } else {
    await supabase.from("gift_unlocks").insert({
      session_id: session.id,
      gift_id: gift.id,
      attempts: 1,
      last_attempt_at: now,
      unlocked_at: isCorrect ? now : null,
    });
  }

  void trackEvent(supabase, {
    sessionId: session.id,
    visitorId,
    type: EVENT_TYPES.PRESENT_CODE_ATTEMPT,
    giftNumber,
    metadata: { correct: isCorrect },
  });

  if (!isCorrect) {
    return NextResponse.json({
      correct: false,
      warning: previousAttempts + 1 >= 5 ? MANY_WRONG_ATTEMPTS_WARNING : undefined,
    });
  }

  const unlockedGifts = Array.from(
    new Set([...session.unlocked_gifts, giftNumber])
  ).sort((a, b) => a - b);

  await supabase
    .from("sessions")
    .update({
      unlocked_gifts: unlockedGifts,
      ...(giftNumber === 1 ? { helena_unlocked: true } : {}),
      ...(giftNumber === 2 ? { laura_unlocked: true } : {}),
      ...(giftNumber === 4 ? { final_photo_unlocked: true } : {}),
    })
    .eq("id", session.id);

  void trackEvent(supabase, {
    sessionId: session.id,
    visitorId,
    type: EVENT_TYPES.PRESENT_UNLOCKED,
    giftNumber,
  });

  return NextResponse.json({
    correct: true,
    messageAfterUnlock: gift.message_after_unlock,
  });
}
