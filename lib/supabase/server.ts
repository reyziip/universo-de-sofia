import { createClient } from "@supabase/supabase-js";

/**
 * Client com a service role key: só pode ser importado por código que roda
 * no servidor (rotas de API, server components). Ignora RLS de propósito —
 * é o único cliente autorizado a ler/gravar respostas, códigos e progresso.
 * Nunca importar este arquivo em um componente "use client".
 */
export function createServiceRoleClient() {
  const url = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    throw new Error(
      "SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY precisam estar configurados no servidor."
    );
  }

  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false },
  });
}
