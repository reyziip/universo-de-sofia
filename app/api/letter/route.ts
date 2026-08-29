import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { requireSession } from "@/lib/session/session";

/**
 * Carta final (seção 18). Só é liberada depois que a fotografia digital
 * foi restaurada (presente 4 desbloqueado) — e a imagem/transcrição só
 * são reveladas depois que o código escrito na carta física é validado
 * em /api/letter/unlock.
 */
export async function GET(request: NextRequest) {
  const supabase = createServiceRoleClient();
  const session = await requireSession(request, supabase);

  if (!session) {
    return NextResponse.json({ error: "Sessão não encontrada." }, { status: 401 });
  }

  if (!session.final_photo_unlocked) {
    return NextResponse.json(
      { error: "A carta ainda não foi desbloqueada." },
      { status: 403 }
    );
  }

  const { data: letter, error } = await supabase
    .from("final_letters")
    .select("image_url, transcript, location_clue")
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: "Erro ao carregar a carta." }, { status: 500 });
  }

  const unlocked = session.final_letter_unlocked;

  return NextResponse.json({
    locationClue: letter?.location_clue ?? "",
    unlocked,
    imageUrl: unlocked ? (letter?.image_url ?? null) : null,
    transcript: unlocked ? (letter?.transcript ?? "") : null,
  });
}
