/**
 * Data do grande dia — mesma referência usada pelo countdown (Tela 1) e
 * pelo bloqueio do botão "Começar": antes dela o botão fica desabilitado,
 * depois dela o countdown vira uma contagem "desde".
 */
export const PARTY_DATE = new Date(2026, 8, 1, 12, 0, 0); // 1º de setembro de 2026, meio-dia

export function hasPartyArrived(): boolean {
  return Date.now() >= PARTY_DATE.getTime();
}

/**
 * Liberação antecipada (menu da engrenagem → "Liberar"): libera o botão
 * "Começar" antes do grande dia, sem precisar esperar a data nem logar
 * como admin. A senha é conferida no servidor (POST /api/access/unlock,
 * contra ADMIN_PASSWORD) — aqui só guardamos o resultado no navegador de
 * quem acertou.
 */
const EARLY_ACCESS_STORAGE_KEY = "sofia:early-access";

export function hasEarlyAccess(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(EARLY_ACCESS_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function grantEarlyAccess(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(EARLY_ACCESS_STORAGE_KEY, "1");
  } catch {
    // localStorage indisponível — sem persistência, mas não quebra o fluxo.
  }
}

/**
 * Usado pelo "Recomeçar" (menu da engrenagem): sem isso, quem já tinha
 * liberação antecipada continuaria acessando o site antes do grande dia
 * mesmo depois do progresso ser zerado.
 */
export function revokeEarlyAccess(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(EARLY_ACCESS_STORAGE_KEY);
  } catch {
    // localStorage indisponível — nada para remover.
  }
}
