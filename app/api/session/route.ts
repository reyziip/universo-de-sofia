import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { requireSession } from "@/lib/session/session";
import { getMainPhotoUrl } from "@/lib/content/main-photo";

/**
 * Snapshot do progresso atual — usado pelo front-end para restaurar o
 * estado da experiência após recarregar a página (seção 21/29).
 */
export async function GET(request: NextRequest) {
  const supabase = createServiceRoleClient();
  const [session, mainPhotoUrl] = await Promise.all([
    requireSession(request, supabase),
    getMainPhotoUrl(supabase),
  ]);

  if (!session) {
    return NextResponse.json({ error: "Sessão não encontrada." }, { status: 401 });
  }

  return NextResponse.json({
    currentChapter: session.current_chapter,
    correctAnswers: session.correct_answers,
    unlockedPieces: session.unlocked_pieces,
    unlockedGifts: session.unlocked_gifts,
    helenaUnlocked: session.helena_unlocked,
    lauraUnlocked: session.laura_unlocked,
    nasaSelected: Boolean(session.nasa_selected_item_id),
    finalPhotoUnlocked: session.final_photo_unlocked,
    finalLetterUnlocked: session.final_letter_unlocked,
    mainPhotoUrl,
  });
}
