import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { requireSession } from "@/lib/session/session";
import { getMainPhotoUrl } from "@/lib/content/main-photo";

/**
 * Retorna a pista de um presente SEM o code_hash. Só libera a pista se
 * o capítulo exigido já foi concluído (ou o presente já foi desbloqueado).
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ number: string }> }
) {
  const { number } = await params;
  const giftNumber = Number(number);

  if (!Number.isInteger(giftNumber) || giftNumber < 1 || giftNumber > 5) {
    return NextResponse.json({ error: "Presente inválido." }, { status: 400 });
  }

  const supabase = createServiceRoleClient();
  const [session, { data: gift, error: giftError }] = await Promise.all([
    requireSession(request, supabase),
    supabase
      .from("gifts")
      .select("id, gift_number, responsible_person, location_type, clue, unlock_after_chapter, message_after_unlock")
      .eq("gift_number", giftNumber)
      .maybeSingle(),
  ]);

  if (!session) {
    return NextResponse.json({ error: "Sessão não encontrada." }, { status: 401 });
  }

  if (giftError) {
    return NextResponse.json({ error: "Erro ao carregar presente." }, { status: 500 });
  }

  if (!gift) {
    return NextResponse.json({ error: "Presente não encontrado." }, { status: 404 });
  }

  const [{ data: unlockRow }, mainPhotoUrl] = await Promise.all([
    supabase
      .from("gift_unlocks")
      .select("attempts, unlocked_at")
      .eq("session_id", session.id)
      .eq("gift_id", gift.id)
      .maybeSingle(),
    giftNumber === 4 ? getMainPhotoUrl(supabase) : Promise.resolve(undefined),
  ]);

  const isUnlocked = Boolean(unlockRow?.unlocked_at);
  const chapterReached = session.current_chapter > gift.unlock_after_chapter;

  if (!isUnlocked && !chapterReached) {
    return NextResponse.json(
      { error: "Este presente ainda não foi desbloqueado." },
      { status: 403 }
    );
  }

  return NextResponse.json({
    giftNumber: gift.gift_number,
    responsiblePerson: gift.responsible_person,
    locationType: gift.location_type,
    clue: gift.clue,
    unlocked: isUnlocked,
    attempts: unlockRow?.attempts ?? 0,
    messageAfterUnlock: isUnlocked ? gift.message_after_unlock : null,
    mainPhotoUrl,
  });
}
