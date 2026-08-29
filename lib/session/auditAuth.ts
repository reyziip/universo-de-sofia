import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";

/**
 * Segunda camada de autenticação, exclusiva da área ADMIN → Configurações
 * → Sessões (seção 2/3 do pedido). Completamente separada do cookie do
 * painel /admin (`sofia_admin`): entrar em Sessões exige as DUAS coisas —
 * estar logado no /admin normal E ter desbloqueado esta área com a senha
 * extra. Mesmo padrão de `lib/session/adminAuth.ts` (HMAC com o mesmo
 * pepper do projeto, comparação em tempo constante, nunca a senha em si
 * no cookie) — só que com uma variável de ambiente própria
 * (SESSION_AUDIT_PASSWORD), para poder ser trocada sem afetar a senha do
 * /admin normal.
 */
export const AUDIT_COOKIE_NAME = "sofia_audit";
const AUDIT_COOKIE_MAX_AGE_SECONDS = 60 * 30; // 30 min de inatividade — seção 4

// Rate limiting sem tabela própria: um cookie assinado (não pode ser
// forjado sem o pepper) guarda a contagem de tentativas erradas e até
// quando o bloqueio vale. Cada tentativa (certa ou errada) também é
// registrada em admin_audit_access_log, então mesmo alguém que apague os
// cookies para burlar o limite deixa rastro ali (seção 3: "aplicar
// proteção contra brute force").
const RATE_LIMIT_COOKIE_NAME = "sofia_audit_rl";
const MAX_ATTEMPTS = 5;
const LOCKOUT_WINDOW_MS = 15 * 60 * 1000; // 15 min

function pepper(): string {
  const value = process.env.SECRET_PEPPER;
  if (!value) throw new Error("SECRET_PEPPER não configurado no ambiente do servidor.");
  return value;
}

function sign(value: string): string {
  return createHmac("sha256", pepper()).update(value).digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
}

function getAuditPassword(): string {
  const password = process.env.SESSION_AUDIT_PASSWORD;
  if (!password) {
    throw new Error("SESSION_AUDIT_PASSWORD não configurada no ambiente do servidor.");
  }
  return password;
}

export function verifyAuditPassword(input: string): boolean {
  return safeEqual(sign(input), sign(getAuditPassword()));
}

function auditSessionToken(): string {
  return sign(`audit:${getAuditPassword()}`);
}

/** Usado em Server Components / Server Actions (cookies() do next/headers). */
export async function isAuditAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const value = cookieStore.get(AUDIT_COOKIE_NAME)?.value;
  if (!value) return false;
  return safeEqual(value, auditSessionToken());
}

/** Usado em Route Handlers, a partir do NextRequest diretamente. */
export function isAuditAuthenticatedFromRequest(request: NextRequest): boolean {
  const value = request.cookies.get(AUDIT_COOKIE_NAME)?.value;
  if (!value) return false;
  return safeEqual(value, auditSessionToken());
}

/**
 * Valor + opções prontos para `cookies().set(...)`. Expira sozinho após
 * 30 min sem nenhuma requisição à área (seção 4: "expiração automática
 * após determinado período de inatividade") — cada requisição bem
 * sucedida às rotas de Sessões renova o cookie (ver requireAudit abaixo),
 * então só expira de fato quem realmente ficou inativo.
 */
export function auditCookieOptions() {
  return {
    name: AUDIT_COOKIE_NAME,
    value: auditSessionToken(),
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: AUDIT_COOKIE_MAX_AGE_SECONDS,
  };
}

type RateLimitPayload = { count: number; windowStartedAt: number };

function parseRateLimitCookie(raw: string | undefined): RateLimitPayload | null {
  if (!raw) return null;
  const [signature, encoded] = raw.split(".");
  if (!signature || !encoded) return null;
  if (!safeEqual(signature, sign(encoded))) return null;

  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    if (
      typeof payload?.count === "number" &&
      typeof payload?.windowStartedAt === "number"
    ) {
      return payload as RateLimitPayload;
    }
    return null;
  } catch {
    return null;
  }
}

function signRateLimitPayload(payload: RateLimitPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${sign(encoded)}.${encoded}`;
}

export type RateLimitCheck = { blocked: boolean; retryAfterSeconds?: number };

/** Só consulta — nunca incrementa. Chamar antes de validar a senha. */
export function checkRateLimit(request: NextRequest): RateLimitCheck {
  const payload = parseRateLimitCookie(request.cookies.get(RATE_LIMIT_COOKIE_NAME)?.value);
  if (!payload) return { blocked: false };

  const elapsed = Date.now() - payload.windowStartedAt;
  if (elapsed > LOCKOUT_WINDOW_MS) return { blocked: false };

  if (payload.count >= MAX_ATTEMPTS) {
    return { blocked: true, retryAfterSeconds: Math.ceil((LOCKOUT_WINDOW_MS - elapsed) / 1000) };
  }

  return { blocked: false };
}

/**
 * Registra uma tentativa errada (incrementa o contador, abrindo uma nova
 * janela de 15 min se a anterior já tiver expirado). Retorna o cookie
 * pronto para gravar na resposta.
 */
export function recordFailedAttempt(request: NextRequest): {
  name: string;
  value: string;
  maxAge: number;
} {
  const existing = parseRateLimitCookie(request.cookies.get(RATE_LIMIT_COOKIE_NAME)?.value);
  const now = Date.now();

  const payload: RateLimitPayload =
    existing && now - existing.windowStartedAt <= LOCKOUT_WINDOW_MS
      ? { count: existing.count + 1, windowStartedAt: existing.windowStartedAt }
      : { count: 1, windowStartedAt: now };

  return {
    name: RATE_LIMIT_COOKIE_NAME,
    value: signRateLimitPayload(payload),
    maxAge: Math.ceil(LOCKOUT_WINDOW_MS / 1000),
  };
}

/** Nome do cookie de rate limit, para quem precisar limpá-lo num sucesso. */
export { RATE_LIMIT_COOKIE_NAME };
