/**
 * Garante que existam linhas para Helena e Laura em pillar_messages.
 * Idempotente: não sobrescreve conteúdo já editado (ex.: pelo painel admin).
 *
 * Uso:
 *   npx tsx --env-file=.env.local scripts/seed-pillars.ts
 */

import { createServiceRoleClient } from "../lib/supabase/server";

async function main() {
  const supabase = createServiceRoleClient();

  for (const pillar of ["helena", "laura"] as const) {
    const { data: existing, error: existingError } = await supabase
      .from("pillar_messages")
      .select("id")
      .eq("pillar", pillar)
      .maybeSingle();

    if (existingError) throw existingError;

    if (existing) {
      console.log(`Pilar "${pillar}" já existe.`);
      continue;
    }

    const { error: insertError } = await supabase
      .from("pillar_messages")
      .insert({ pillar, message: "" });

    if (insertError) throw insertError;
    console.log(`Pilar "${pillar}" criado (mensagem/mídia pendentes).`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
