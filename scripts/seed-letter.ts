/**
 * Garante que exista uma linha em final_letters, com um código secreto
 * (o mesmo escrito na carta física). Idempotente: não sobrescreve
 * imagem/transcrição/código já existentes — só preenche o que faltar.
 *
 * Uso: npx tsx --env-file=.env.local scripts/seed-letter.ts
 */

import { createServiceRoleClient } from "../lib/supabase/server";
import { hashCode } from "../lib/crypto/code";
import { generateSecretCode } from "../lib/utils/generateSecretCode";
import { letter } from "../lib/content/copy";

async function main() {
  const supabase = createServiceRoleClient();

  const { data: existing, error: existingError } = await supabase
    .from("final_letters")
    .select("id, code_hash")
    .maybeSingle();

  if (existingError) throw existingError;

  if (existing) {
    if (existing.code_hash) {
      console.log("Carta final já existe, com código já definido — nada para fazer.");
      return;
    }

    const code = generateSecretCode("SOF5");
    const { error } = await supabase
      .from("final_letters")
      .update({ code_hash: hashCode(code) })
      .eq("id", existing.id);

    if (error) throw error;

    console.log("Código gerado agora (guarde em local seguro — não será exibido de novo):");
    console.log(`  Carta: ${code}`);
    return;
  }

  const code = generateSecretCode("SOF5");

  const { error } = await supabase.from("final_letters").insert({
    image_url: null,
    transcript: letter.transcript,
    location_clue: letter.locationClue,
    code_hash: hashCode(code),
  });

  if (error) throw error;

  console.log("Linha da carta final criada (imagem pendente).");
  console.log("\nCódigo gerado agora (guarde em local seguro — não será exibido de novo):");
  console.log(`  Carta: ${code}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
