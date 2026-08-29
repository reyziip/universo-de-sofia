import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { requireSession } from "@/lib/session/session";
import { pillars } from "@/lib/content/copy";

/**
 * Retorna o conteúdo de Helena e Laura. Cada pilar só aparece depois que
 * o presente correspondente (1 = Helena, 2 = Laura) foi desbloqueado —
 * a seção conjunta só aparece quando os dois já apareceram.
 */
export async function GET(request: NextRequest) {
  const supabase = createServiceRoleClient();
  const session = await requireSession(request, supabase);

  if (!session) {
    return NextResponse.json({ error: "Sessão não encontrada." }, { status: 401 });
  }

  const { data: rows } = await supabase
    .from("pillar_messages")
    .select("pillar, message, photo_url, video_url, audio_url");

  const helenaRow = rows?.find((r) => r.pillar === "helena");
  const lauraRow = rows?.find((r) => r.pillar === "laura");

  return NextResponse.json({
    helena: session.helena_unlocked
      ? {
          title: pillars.helena.title,
          text: pillars.helena.text,
          message: helenaRow?.message || null,
          photoUrl: helenaRow?.photo_url ?? null,
          videoUrl: helenaRow?.video_url ?? null,
          audioUrl: helenaRow?.audio_url ?? null,
        }
      : null,
    laura: session.laura_unlocked
      ? {
          title: pillars.laura.title,
          text: pillars.laura.text,
          message: lauraRow?.message || null,
          photoUrl: lauraRow?.photo_url ?? null,
          videoUrl: lauraRow?.video_url ?? null,
          audioUrl: lauraRow?.audio_url ?? null,
        }
      : null,
    jointText:
      session.helena_unlocked && session.laura_unlocked ? pillars.jointText : null,
  });
}
