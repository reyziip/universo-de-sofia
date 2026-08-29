"use client";

import { useEffect } from "react";

const SENT_FLAG_KEY = "sofia_device_info_sent";

/**
 * Complemento silencioso do rastreamento feito no servidor (proxy.ts):
 * resolução de tela, timezone e idioma só existem no navegador. Dispara
 * uma única vez por aba (sessionStorage evita reenviar a cada navegação
 * client-side, já que o layout raiz nunca desmonta entre páginas) e nunca
 * bloqueia nada — sem await na UI, sem loading, sem retry. Se falhar, a
 * experiência da Sofia continua exatamente igual (seção 22 do pedido).
 * Não renderiza nada.
 */
export function DeviceInfoBeacon() {
  useEffect(() => {
    try {
      if (sessionStorage.getItem(SENT_FLAG_KEY) === "1") return;
      sessionStorage.setItem(SENT_FLAG_KEY, "1");
    } catch {
      // sessionStorage indisponível — segue sem a flag, na pior das
      // hipóteses envia de novo numa próxima navegação da mesma aba.
    }

    fetch("/api/track/device", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      keepalive: true,
      body: JSON.stringify({
        screenWidth: window.screen?.width ?? null,
        screenHeight: window.screen?.height ?? null,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        language: navigator.language,
      }),
    }).catch(() => {
      // best-effort — ver comentário acima.
    });
  }, []);

  return null;
}
