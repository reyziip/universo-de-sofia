import { createServiceRoleClient } from "@/lib/supabase/server";
import { getSiteSettings } from "@/lib/settings/getSiteSettings";

// Sem nada que force renderização dinâmica (nenhum cookie/header lido),
// o Next pré-renderizaria esta página como estática no build — a
// mensagem de manutenção ficaria congelada do momento do build, nunca
// refletindo o que o admin edita depois. Força buscar de novo a cada
// acesso.
export const dynamic = "force-dynamic";

/**
 * Página pública mostrada pelo proxy.ts enquanto o modo manutenção está
 * ligado (ou "permitir novas sessões" está desligado para quem ainda não
 * tem uma sessão) — busca a mensagem direto do banco a cada acesso, para
 * nunca mostrar um texto desatualizado mesmo que o proxy esteja usando o
 * cache de alguns segundos das próprias configurações.
 */
export default async function MaintenancePage() {
  const supabase = createServiceRoleClient();
  const settings = await getSiteSettings(supabase);

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-16 text-center">
      <p className="font-sans text-xs tracking-[0.3em] uppercase text-periwinkle">
        O Universo de Sofia
      </p>
      <h1 className="font-display text-2xl text-ivory md:text-3xl">Voltamos já.</h1>
      <p className="max-w-md font-sans text-silver whitespace-pre-line">
        {settings.maintenanceMessage}
      </p>
    </main>
  );
}
