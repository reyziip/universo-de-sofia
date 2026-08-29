import type { SiteSettings } from "./types";

/**
 * Espelha exatamente os valores padrão da migração (site_settings) — é a
 * fonte única de verdade para "configuração zerada = comportamento atual
 * do site". Reusada como valor inicial antes da primeira leitura do banco
 * e pelo botão "Restaurar padrão" do painel.
 */
export const DEFAULT_SETTINGS: SiteSettings = {
  experienceActive: true,
  allowNewSessions: true,
  maintenanceMode: false,
  maintenanceMessage: "Esta experiência está passando por alguns ajustes.",
  animationsEnabled: true,
  particlesEnabled: true,
  backgroundMusicEnabled: false,
  particleDensity: 1,
  glowIntensity: 1,
  parallaxIntensity: 1,
  mobilePreset: "balanced",
  closingButtonDelaySeconds: 10,
  updatedAt: null,
};
