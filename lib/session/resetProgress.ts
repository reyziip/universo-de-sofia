import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Zera todo o progresso de uma sessão existente: capítulo volta a 1,
 * nenhuma peça/presente/pilar liberado, carta e foto final bloqueadas de
 * novo. Usado tanto pelo "Retornar ao início da experiência" (encerramento,
 * sem senha — é a conclusão natural da jornada) quanto poderia ser reusado
 * pelo reset da engrenagem no futuro.
 */
export async function resetSessionProgress(
  supabase: SupabaseClient,
  sessionId: string
): Promise<{ error: boolean }> {
  await supabase.from("answers").delete().eq("session_id", sessionId);
  await supabase.from("gift_unlocks").delete().eq("session_id", sessionId);

  const { error } = await supabase
    .from("sessions")
    .update({
      current_chapter: 1,
      correct_answers: 0,
      unlocked_pieces: [],
      unlocked_gifts: [],
      helena_unlocked: false,
      laura_unlocked: false,
      nasa_selected_item_id: null,
      final_photo_unlocked: false,
      final_letter_unlocked: false,
    })
    .eq("id", sessionId);

  return { error: Boolean(error) };
}
