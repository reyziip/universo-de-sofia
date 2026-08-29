import type { SupabaseClient } from "@supabase/supabase-js";
import { DEFAULT_SETTINGS } from "./defaults";
import type { SiteSettings, SiteSettingsRow } from "./types";

const SETTINGS_COLUMNS =
  "id, experience_active, allow_new_sessions, maintenance_mode, maintenance_message, animations_enabled, particles_enabled, background_music_enabled, particle_density, glow_intensity, parallax_intensity, mobile_preset, closing_button_delay_seconds, updated_at";

function rowToSettings(row: SiteSettingsRow): SiteSettings {
  return {
    experienceActive: row.experience_active,
    allowNewSessions: row.allow_new_sessions,
    maintenanceMode: row.maintenance_mode,
    maintenanceMessage: row.maintenance_message,
    animationsEnabled: row.animations_enabled,
    particlesEnabled: row.particles_enabled,
    backgroundMusicEnabled: row.background_music_enabled,
    particleDensity: row.particle_density,
    glowIntensity: row.glow_intensity,
    parallaxIntensity: row.parallax_intensity,
    mobilePreset: row.mobile_preset,
    closingButtonDelaySeconds: row.closing_button_delay_seconds,
    updatedAt: row.updated_at,
  };
}

/**
 * Configurações globais de comportamento do site (site_settings, linha
 * única) — controladas pela aba "Configurações" do painel /admin. Sem
 * linha salva ainda (nunca configurado, ou tabela recém-criada), cai nos
 * mesmos padrões que já descrevem o comportamento atual do site, sem
 * gravar nada — só a ação de salvar do admin cria a linha de fato.
 */
export async function getSiteSettings(supabase: SupabaseClient): Promise<SiteSettings> {
  const { data } = await supabase
    .from("site_settings")
    .select(SETTINGS_COLUMNS)
    .maybeSingle<SiteSettingsRow>();

  return data ? rowToSettings(data) : DEFAULT_SETTINGS;
}
