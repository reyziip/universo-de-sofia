/**
 * Popula nasa_items a partir de lib/content/server-only/nasa-content.ts.
 * Idempotente por order_index: apaga e recria a cada execução, então
 * edite o arquivo de conteúdo e rode de novo sempre que quiser atualizar.
 *
 * Uso: npx tsx --env-file=.env.local scripts/seed-nasa.ts
 */

import { createServiceRoleClient } from "../lib/supabase/server";
import { nasaItemsContent } from "../lib/content/server-only/nasa-content";

async function main() {
  const supabase = createServiceRoleClient();

  await supabase.from("nasa_items").delete().neq("id", "00000000-0000-0000-0000-000000000000");

  for (const item of nasaItemsContent) {
    const { error } = await supabase.from("nasa_items").insert({
      order_index: item.orderIndex,
      image_url: item.imageUrl,
      object_name: item.objectName,
      year: item.year,
      description: item.description,
      credit: item.credit,
      source_url: item.sourceUrl,
    });

    if (error) throw error;
    console.log(`Item ${item.orderIndex} — ${item.objectName}`);
  }

  console.log(`Concluído: ${nasaItemsContent.length} itens da NASA inseridos.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
