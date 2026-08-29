/**
 * Popula chapters / questions / puzzle_pieces no Supabase a partir do
 * conteúdo real em lib/content/server-only/quiz-content.ts.
 *
 * Uso:
 *   npx tsx --env-file=.env.local scripts/seed.ts
 *
 * Requer no ambiente: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SECRET_PEPPER.
 * Idempotente: apaga e recria chapters/questions/puzzle_pieces a cada execução.
 */

import { createServiceRoleClient } from "../lib/supabase/server";
import { hashCode } from "../lib/crypto/code";
import { chaptersContent } from "../lib/content/server-only/quiz-content";

async function main() {
  const supabase = createServiceRoleClient();

  console.log("Limpando chapters/questions/puzzle_pieces existentes...");
  await supabase.from("puzzle_pieces").delete().neq("id", "00000000-0000-0000-0000-000000000000");
  await supabase.from("questions").delete().neq("id", "00000000-0000-0000-0000-000000000000");
  await supabase.from("chapters").delete().neq("id", "00000000-0000-0000-0000-000000000000");

  let pieceIndex = 0;

  for (const chapter of chaptersContent) {
    const { data: chapterRow, error: chapterError } = await supabase
      .from("chapters")
      .insert({
        order_index: chapter.orderIndex,
        title: chapter.title,
        intro_text: chapter.introText,
        outro_text: chapter.outroText,
      })
      .select()
      .single();

    if (chapterError || !chapterRow) {
      throw chapterError ?? new Error("Falha ao inserir capítulo.");
    }

    console.log(`Capítulo ${chapter.orderIndex} — ${chapter.title}`);

    for (const question of chapter.questions) {
      const { data: questionRow, error: questionError } = await supabase
        .from("questions")
        .insert({
          chapter_id: chapterRow.id,
          order_index: question.orderIndex,
          prompt: question.prompt,
          options: question.options,
          answer_hash: hashCode(question.correctOptionId),
          any_answer_correct: question.anyAnswerCorrect ?? false,
        })
        .select()
        .single();

      if (questionError || !questionRow) {
        throw questionError ?? new Error("Falha ao inserir pergunta.");
      }

      const { error: pieceError } = await supabase.from("puzzle_pieces").insert({
        piece_index: pieceIndex,
        question_id: questionRow.id,
      });

      if (pieceError) {
        throw pieceError;
      }

      console.log(`  Q${question.orderIndex} -> peça ${pieceIndex}`);
      pieceIndex += 1;
    }
  }

  console.log(`Concluído: ${pieceIndex} perguntas / peças inseridas.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
