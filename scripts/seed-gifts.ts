/**
 * Cria os 4 presentes no banco, gerando um código aleatório para cada um
 * que ainda não existir. Idempotente: presentes já cadastrados são
 * ignorados (o código real, impresso no presente físico, nunca é
 * regenerado sem querer).
 *
 * Uso:
 *   npx tsx --env-file=.env.local scripts/seed-gifts.ts
 *
 * Requer no ambiente: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SECRET_PEPPER.
 */

import { createServiceRoleClient } from "../lib/supabase/server";
import { hashCode } from "../lib/crypto/code";
import { generateSecretCode } from "../lib/utils/generateSecretCode";
import { giftsContent } from "../lib/content/server-only/gift-content";

async function main() {
  const supabase = createServiceRoleClient();
  const generatedCodes: { giftNumber: number; code: string }[] = [];

  for (const gift of giftsContent) {
    const { data: existing, error: existingError } = await supabase
      .from("gifts")
      .select("id")
      .eq("gift_number", gift.giftNumber)
      .maybeSingle();

    if (existingError) throw existingError;

    if (existing) {
      console.log(`Presente ${gift.giftNumber} já existe — mantendo código atual.`);
      continue;
    }

    const code = generateSecretCode(`SOF${gift.giftNumber}`);

    const { error: insertError } = await supabase.from("gifts").insert({
      gift_number: gift.giftNumber,
      responsible_person: gift.responsiblePerson,
      location_type: gift.locationType,
      clue: gift.clue,
      location: gift.location,
      code_hash: hashCode(code),
      unlock_after_chapter: gift.unlockAfterChapter,
      message_after_unlock: gift.messageAfterUnlock,
    });

    if (insertError) throw insertError;

    generatedCodes.push({ giftNumber: gift.giftNumber, code });
  }

  if (generatedCodes.length === 0) {
    console.log("Nenhum presente novo — nada para gerar.");
    return;
  }

  console.log("\nCódigos gerados agora (guarde em local seguro — não serão exibidos de novo):");
  for (const { giftNumber, code } of generatedCodes) {
    console.log(`  Presente ${giftNumber}: ${code}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
