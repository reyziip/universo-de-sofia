import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { ADMIN_COOKIE_NAME, verifyAdminCookieToken } from "@/lib/session/adminAuth";
import {
  auditCookieOptions,
  checkRateLimit,
  recordFailedAttempt,
  verifyAuditPassword,
  RATE_LIMIT_COOKIE_NAME,
} from "@/lib/session/auditAuth";
import { getClientIp, hashIp } from "@/lib/tracking/ipAddress";

/**
 * Desbloqueia a área Sessões com a segunda senha (SESSION_AUDIT_PASSWORD).
 * Exige já estar autenticado no /admin normal — sem isso, nem chega a
 * validar a senha extra. Toda tentativa (certa ou errada) é registrada em
 * admin_audit_access_log, sem nunca guardar a senha em si (seção 3).
 */
export async function POST(request: NextRequest) {
  const isAdmin = verifyAdminCookieToken(request.cookies.get(ADMIN_COOKIE_NAME)?.value);
  if (!isAdmin) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const rateLimit = checkRateLimit(request);
  if (rateLimit.blocked) {
    return NextResponse.json(
      { error: "Muitas tentativas. Tente novamente em alguns minutos." },
      { status: 429, headers: { "Retry-After": String(rateLimit.retryAfterSeconds ?? 900) } }
    );
  }

  const body = await request.json().catch(() => null);
  const password = body?.password;

  const supabase = createServiceRoleClient();
  const ipHash = hashIp(getClientIp(request));

  if (typeof password !== "string" || !verifyAuditPassword(password)) {
    const failedCookie = recordFailedAttempt(request);
    await supabase.from("admin_audit_access_log").insert({ success: false, ip_hash: ipHash });

    // Sem detalhes do motivo (seção 4: "não revelar detalhes; não indicar
    // qual parte da senha está errada").
    const response = NextResponse.json({ error: "Senha incorreta." }, { status: 403 });
    response.cookies.set(failedCookie.name, failedCookie.value, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: failedCookie.maxAge,
    });
    return response;
  }

  await supabase.from("admin_audit_access_log").insert({ success: true, ip_hash: ipHash });

  const response = NextResponse.json({ ok: true });
  response.cookies.set(auditCookieOptions());
  // Sucesso zera qualquer contagem de tentativas erradas anterior.
  response.cookies.delete(RATE_LIMIT_COOKIE_NAME);
  return response;
}
