/**
 * Leitura leve do cabeçalho User-Agent para o painel de Sessões (ADMIN →
 * Configurações → Sessões) — sistema operacional, navegador e tipo de
 * dispositivo. De propósito sem biblioteca externa (ex.: ua-parser-js):
 * é um projeto pequeno, autocontido, e os poucos padrões abaixo cobrem os
 * navegadores/aparelhos reais que acessam o site. Heurística, não
 * garantida a 100% (nenhum parser de UA é), mas suficiente para
 * diferenciar sessões no painel.
 */

export type ParsedDevice = {
  deviceType: "mobile" | "tablet" | "desktop" | "unknown";
  os: string | null;
  browser: string | null;
};

function detectOs(ua: string): string | null {
  if (/iPhone|iPad|iPod/i.test(ua)) return "iOS";
  if (/Android/i.test(ua)) return "Android";
  if (/Windows NT/i.test(ua)) return "Windows";
  if (/Mac OS X/i.test(ua)) return "macOS";
  if (/CrOS/i.test(ua)) return "ChromeOS";
  if (/Linux/i.test(ua)) return "Linux";
  return null;
}

function detectBrowser(ua: string): string | null {
  // Ordem importa: vários navegadores incluem "Safari"/"Chrome" no próprio
  // UA por compatibilidade — os mais específicos precisam vir antes.
  if (/EdgiOS|Edg\//i.test(ua)) return "Edge";
  if (/OPR\/|Opera/i.test(ua)) return "Opera";
  if (/SamsungBrowser/i.test(ua)) return "Samsung Internet";
  if (/FBAN|FBAV|Instagram/i.test(ua)) return "Navegador in-app (Facebook/Instagram)";
  if (/CriOS|Chrome\//i.test(ua)) return "Chrome";
  if (/FxiOS|Firefox\//i.test(ua)) return "Firefox";
  if (/Version\/.*Safari/i.test(ua)) return "Safari";
  if (/Safari/i.test(ua)) return "Safari";
  return null;
}

function detectDeviceType(ua: string): ParsedDevice["deviceType"] {
  if (/iPad/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) return "tablet";
  if (/Mobi|iPhone|iPod|Android/i.test(ua)) return "mobile";
  if (ua.length > 0) return "desktop";
  return "unknown";
}

export function parseUserAgent(userAgent: string | null | undefined): ParsedDevice {
  const ua = userAgent ?? "";
  if (!ua) return { deviceType: "unknown", os: null, browser: null };

  return {
    deviceType: detectDeviceType(ua),
    os: detectOs(ua),
    browser: detectBrowser(ua),
  };
}
