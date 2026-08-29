const PREFIX = "nextscreen:";

/**
 * Cache de uso único (sessionStorage) para o payload da próxima tela.
 * Capitulo/[n] dispara o fetch em segundo plano assim que a última
 * pergunta é respondida e confirmada no servidor; a tela seguinte
 * (presente/nasa/foto-final) consome o resultado no primeiro render em
 * vez de esperar sua própria ida à API. Some depois de lido — não deve
 * ser reaproveitado numa visita futura à mesma rota.
 */
export function stashPrefetch(key: string, data: unknown): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(PREFIX + key, JSON.stringify(data));
  } catch {
    // sessionStorage indisponível — prefetch é só otimização.
  }
}

export function consumePrefetch<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(PREFIX + key);
    if (!raw) return null;
    window.sessionStorage.removeItem(PREFIX + key);
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}
