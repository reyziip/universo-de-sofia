import { createHash } from "crypto";
import type { NextRequest } from "next/server";

/**
 * O Next.js não expõe mais `request.ip` diretamente — depende do
 * proxy/CDN na frente (Vercel, etc.) preencher `x-forwarded-for`. Pega o
 * primeiro IP da lista (o do visitante real; os seguintes, se houver, são
 * proxies intermediários). Sem proxy na frente (ex.: rodando local),
 * retorna null — o painel mostra "Não disponível" nesse caso.
 */
export function getClientIp(request: NextRequest): string | null {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const first = forwardedFor.split(",")[0]?.trim();
    if (first) return first;
  }

  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp.trim();

  return null;
}

/**
 * Hash unidirecional do IP (com o mesmo pepper do resto do projeto) —
 * usado só no log de tentativas de acesso à área de Sessões (seção 3),
 * onde o objetivo é auditoria/proteção contra força bruta, não
 * identificar visitante por IP legível. Diferente de `session_devices.ip`
 * (guardado em texto, ver seção 6 do pedido), que fica visível só dentro
 * do painel já protegido pela segunda senha.
 */
export function hashIp(ip: string | null): string | null {
  if (!ip) return null;
  const pepper = process.env.SECRET_PEPPER;
  if (!pepper) return null;
  return createHash("sha256").update(pepper).update(ip).digest("hex").slice(0, 32);
}
