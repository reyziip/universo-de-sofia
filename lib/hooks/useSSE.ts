"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Consome um endpoint de Server-Sent Events (ver lib/admin/audit/sse.ts)
 * e mantém o último payload em estado — usado pelo painel ADMIN →
 * Sessões para ficar "ao vivo" sem polling manual no cliente. Reabre a
 * conexão sozinho quando `url` muda (troca de filtro/página/sessão) e
 * fecha a anterior. `error` só fica true se o primeiro payload nunca
 * chegou — o navegador já reconecta EventSource sozinho em quedas
 * transitórias, então não trata todo `onerror` como fatal.
 */
export function useSSE<T>(url: string | null): { data: T | null; error: boolean } {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState(false);
  const receivedFirst = useRef(false);

  useEffect(() => {
    if (!url) return;

    // Reset de um ref (nunca dispara render) — os setState de verdade só
    // acontecem dentro dos callbacks abaixo, em reação ao que a conexão
    // recebe, nunca de forma síncrona no corpo do efeito. Dados da URL
    // anterior continuam na tela até o primeiro payload da nova chegar,
    // evitando o "pisca" de recarregar do zero a cada troca de filtro.
    receivedFirst.current = false;

    const source = new EventSource(url);

    source.onopen = () => setError(false);

    source.onmessage = (event) => {
      try {
        receivedFirst.current = true;
        setError(false);
        setData(JSON.parse(event.data));
      } catch {
        // payload malformado num tick pontual — ignora, o próximo tick corrige.
      }
    };

    source.onerror = () => {
      if (!receivedFirst.current) setError(true);
    };

    return () => source.close();
  }, [url]);

  return { data, error };
}
