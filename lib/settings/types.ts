export type MobilePreset = "performance" | "balanced" | "quality";

export type SiteSettings = {
  experienceActive: boolean;
  allowNewSessions: boolean;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  animationsEnabled: boolean;
  particlesEnabled: boolean;
  backgroundMusicEnabled: boolean;
  particleDensity: number;
  glowIntensity: number;
  parallaxIntensity: number;
  mobilePreset: MobilePreset;
  closingButtonDelaySeconds: number;
  updatedAt: string | null;
};

/** Formato bruto da linha em site_settings (snake_case, direto do banco). */
export type SiteSettingsRow = {
  id: string;
  experience_active: boolean;
  allow_new_sessions: boolean;
  maintenance_mode: boolean;
  maintenance_message: string;
  animations_enabled: boolean;
  particles_enabled: boolean;
  background_music_enabled: boolean;
  particle_density: number;
  glow_intensity: number;
  parallax_intensity: number;
  mobile_preset: MobilePreset;
  closing_button_delay_seconds: number;
  updated_at: string;
};
