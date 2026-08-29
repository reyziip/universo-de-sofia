import { randomUUID } from "crypto";
import type { NextRequest } from "next/server";

/**
 * Cookie separado do `sofia_session` (progresso da experiência): guarda
 * um identificador que sobrevive a um "Recomeçar" — permite ver, no
 * painel de Sessões, várias visitas do mesmo aparelho ao longo do tempo
 * (seção 5 do pedido) mesmo depois do progresso ser resetado. Vida longa
 * (2 anos), httpOnly (só o servidor precisa dele).
 */
export const VISITOR_COOKIE_NAME = "sofia_visitor";
const VISITOR_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365 * 2;

export function getOrCreateVisitorId(request: NextRequest): {
  visitorId: string;
  isNew: boolean;
} {
  const existing = request.cookies.get(VISITOR_COOKIE_NAME)?.value;
  if (existing) return { visitorId: existing, isNew: false };
  return { visitorId: randomUUID(), isNew: true };
}

/** Lê o visitor_id sem criar um novo — usado nas rotas de API que só
 * registram eventos de uma sessão já existente (o cookie sempre já
 * existe nesse ponto, criado pelo proxy.ts na primeira visita). */
export function getVisitorId(request: NextRequest): string | null {
  return request.cookies.get(VISITOR_COOKIE_NAME)?.value ?? null;
}

export function visitorCookieOptions(visitorId: string) {
  return {
    name: VISITOR_COOKIE_NAME,
    value: visitorId,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: VISITOR_COOKIE_MAX_AGE_SECONDS,
  };
}
