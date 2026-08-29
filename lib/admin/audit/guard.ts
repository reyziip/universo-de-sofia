import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminCookieToken } from "@/lib/session/adminAuth";
import { isAuditAuthenticatedFromRequest } from "@/lib/session/auditAuth";

/**
 * Toda rota de API da área Sessões passa por aqui primeiro (seção 3/27 do
 * pedido: "a API/endpoints responsáveis pelos dados também precisam
 * exigir autorização" — nunca confiar só na interface escondendo o
 * botão). Exige as DUAS camadas: cookie do /admin normal E cookie da
 * segunda senha desta área especificamente. Sem sessão real por trás de
 * nenhuma delas, a rota nunca chega a tocar o banco.
 */
export function requireAuditRequest(request: NextRequest): NextResponse | null {
  const isAdmin = verifyAdminCookieToken(request.cookies.get(ADMIN_COOKIE_NAME)?.value);
  if (!isAdmin) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  if (!isAuditAuthenticatedFromRequest(request)) {
    return NextResponse.json({ error: "Área bloqueada." }, { status: 403 });
  }

  return null;
}
