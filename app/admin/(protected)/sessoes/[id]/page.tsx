import { isAuditAuthenticated } from "@/lib/session/auditAuth";
import { AuditGate } from "@/components/admin/audit/AuditGate";
import { SessionDetail } from "@/components/admin/audit/SessionDetail";

export default async function SessionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const authorized = await isAuditAuthenticated();
  const { id } = await params;

  if (!authorized) {
    return <AuditGate />;
  }

  return <SessionDetail sessionId={id} />;
}
