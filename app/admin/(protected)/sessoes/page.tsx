import { isAuditAuthenticated } from "@/lib/session/auditAuth";
import { AuditGate } from "@/components/admin/audit/AuditGate";
import { AuditDashboard } from "@/components/admin/audit/AuditDashboard";

/**
 * ADMIN → Configurações → Sessões. Segunda camada de senha, exclusiva
 * desta área (ver lib/session/auditAuth.ts) — estar logado no /admin
 * normal (já garantido pelo layout de app/admin/(protected)) não basta.
 * A checagem acontece aqui no servidor a cada carregamento: sem o cookie
 * de auditoria válido, a página nunca renderiza os dados, só o formulário
 * de senha — mesmo que alguém acesse a URL direto.
 */
export default async function SessoesPage() {
  const authorized = await isAuditAuthenticated();

  if (!authorized) {
    return <AuditGate />;
  }

  return <AuditDashboard />;
}
