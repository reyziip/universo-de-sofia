import type { SiteSettings } from "./types";

/**
 * Aplica a densidade configurada no painel POR CIMA da redução por celular
 * que cada componente de efeito já fazia (nunca no lugar dela): primeiro
 * corta pela metade no mobile (como sempre), depois corta de novo pela
 * fração escolhida em "Aparência" (`particleDensity`, 0 a 1). Se
 * partículas ou animações estiverem desligadas nas configurações, não
 * monta nenhum elemento decorativo — mesmo caminho que `useReducedMotion`
 * já usa hoje para isso.
 */
export function applyDensity<T>(
  items: T[],
  isMobile: boolean,
  settings: Pick<SiteSettings, "particlesEnabled" | "animationsEnabled" | "particleDensity">
): T[] {
  if (!settings.particlesEnabled || !settings.animationsEnabled) return [];

  const mobileReduced = isMobile ? items.filter((_, index) => index % 2 === 0) : items;
  const targetCount = Math.round(mobileReduced.length * settings.particleDensity);
  return mobileReduced.slice(0, Math.max(0, targetCount));
}
