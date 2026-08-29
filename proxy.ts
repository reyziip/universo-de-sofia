import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { createAnonymousSession, SESSION_COOKIE_NAME } from "@/lib/session/session";
import { ADMIN_COOKIE_NAME, verifyAdminCookieToken } from "@/lib/session/adminAuth";
import { getSiteSettings } from "@/lib/settings/getSiteSettings";
import { getOrCreateVisitorId, visitorCookieOptions } from "@/lib/tracking/visitorId";
import { parseUserAgent } from "@/lib/tracking/deviceParser";
import { getClientIp } from "@/lib/tracking/ipAddress";
import { trackEvent } from "@/lib/tracking/trackEvent";
import { EVENT_TYPES } from "@/lib/tracking/eventTypes";

type GateFlags = {
  maintenanceMode: boolean;
  maintenanceMessage: string;
  allowNewSessions: boolean;
};

// Guardado no processo do servidor entre requisições (Proxy roda em
// runtime Node.js por padrão nesta versão do Next.js — confirmado em
// node_modules/next/dist/docs — então uma variável de módulo persiste
// normalmente, sem precisar de nada externo). Sem isso, todo visitante
// que já tem cookie de sessão (a imensa maioria das navegações) passaria a
// gerar uma consulta ao banco a cada troca de página só para saber se o
// modo manutenção está ligado — 15s de atraso pra esse aviso valer é
// imperceptível, e evita destruir a otimização de "zero consultas para
// quem já tem sessão" que este arquivo já tinha antes.
let gateCache: { value: GateFlags; expiresAt: number } | null = null;
const GATE_CACHE_TTL_MS = 15_000;

async function getGateFlags(
  supabase: ReturnType<typeof createServiceRoleClient>
): Promise<GateFlags> {
  const now = Date.now();
  if (gateCache && gateCache.expiresAt > now) {
    return gateCache.value;
  }

  const settings = await getSiteSettings(supabase);
  const value: GateFlags = {
    maintenanceMode: settings.maintenanceMode,
    maintenanceMessage: settings.maintenanceMessage,
    allowNewSessions: settings.allowNewSessions,
  };
  gateCache = { value, expiresAt: now + GATE_CACHE_TTL_MS };
  return value;
}

/**
 * O site é totalmente público: quem chega sem cookie de sessão (primeira
 * visita) ganha uma sessão anônima automaticamente, antes mesmo da página
 * renderizar. Não há token de convite — o acesso ao conteúdo continua
 * protegido pelas senhas de cada capítulo/presente/carta e pela senha de
 * admin (engrenagem), não por um link exclusivo.
 *
 * Também aplica, antes de tudo, o modo manutenção e o controle de "novas
 * sessões" configurados em /admin > Configurações — o próprio admin
 * (cookie válido) sempre passa direto, para poder desligar de novo.
 */
export async function proxy(request: NextRequest) {
  const supabase = createServiceRoleClient();
  const gate = await getGateFlags(supabase);
  const isAdmin = verifyAdminCookieToken(request.cookies.get(ADMIN_COOKIE_NAME)?.value);

  if (gate.maintenanceMode && !isAdmin) {
    return NextResponse.rewrite(new URL("/manutencao", request.url));
  }

  if (request.cookies.has(SESSION_COOKIE_NAME)) {
    return NextResponse.next();
  }

  if (!gate.allowNewSessions && !isAdmin) {
    return NextResponse.rewrite(new URL("/manutencao", request.url));
  }

  const session = await createAnonymousSession(supabase);
  const { visitorId } = getOrCreateVisitorId(request);
  const { deviceType, os, browser } = parseUserAgent(request.headers.get("user-agent"));

  const response = NextResponse.next();
  response.cookies.set(SESSION_COOKIE_NAME, session.id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  response.cookies.set(visitorCookieOptions(visitorId));

  // Registro do dispositivo + primeiro evento da jornada (ADMIN →
  // Configurações → Sessões). Só acontece aqui, uma vez por sessão nova —
  // a "fast path" acima (cookie já existe) nunca toca o banco por causa
  // disto, então o custo de performance é zero para a esmagadora maioria
  // das requisições (seção 19/22: nunca pode pesar a experiência real).
  // Aguardado (não fire-and-forget): em ambiente serverless o processo
  // pode ser encerrado assim que a resposta é enviada, então um "dispara
  // e esquece" aqui arriscaria o evento nunca ser gravado de verdade —
  // mas por acontecer só na primeira visita (não a cada navegação), o
  // custo extra é imperceptível. Envolto em try/catch: uma falha aqui
  // nunca pode impedir a pessoa de entrar no site.
  try {
    await supabase.from("session_devices").insert({
      session_id: session.id,
      visitor_id: visitorId,
      ip: getClientIp(request),
      user_agent: request.headers.get("user-agent"),
      device_type: deviceType,
      os,
      browser,
      language: request.headers.get("accept-language")?.split(",")[0]?.trim() ?? null,
      entry_path: request.nextUrl.pathname,
    });

    await trackEvent(supabase, {
      sessionId: session.id,
      visitorId,
      type: EVENT_TYPES.SESSION_STARTED,
      metadata: { entryPath: request.nextUrl.pathname },
    });
  } catch {
    // best-effort — ver comentário acima.
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!api|admin|manutencao|_next/static|_next/image|favicon.ico|robots.txt|icon.png).*)",
  ],
};
