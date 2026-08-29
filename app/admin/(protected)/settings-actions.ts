"use server";

import { revalidatePath } from "next/cache";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/session/adminAuth";
import { DEFAULT_SETTINGS } from "@/lib/settings/defaults";
import type { MobilePreset } from "@/lib/settings/types";
import { ActionState } from "@/lib/admin/actionState";

const MOBILE_PRESETS: MobilePreset[] = ["performance", "balanced", "quality"];

function clamp01(value: number): number {
  if (Number.isNaN(value)) return 1;
  return Math.min(1, Math.max(0, value));
}

export async function updateSiteSettingsAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireAdmin();

  const mobilePreset = String(formData.get("mobilePreset") ?? "balanced");
  const closingButtonDelaySeconds = Math.min(
    120,
    Math.max(0, Math.round(Number(formData.get("closingButtonDelaySeconds") ?? 10)))
  );

  const values = {
    experience_active: formData.get("experienceActive") === "on",
    allow_new_sessions: formData.get("allowNewSessions") === "on",
    maintenance_mode: formData.get("maintenanceMode") === "on",
    maintenance_message:
      String(formData.get("maintenanceMessage") ?? "").trim() ||
      DEFAULT_SETTINGS.maintenanceMessage,
    animations_enabled: formData.get("animationsEnabled") === "on",
    particles_enabled: formData.get("particlesEnabled") === "on",
    background_music_enabled: formData.get("backgroundMusicEnabled") === "on",
    particle_density: clamp01(Number(formData.get("particleDensity"))),
    glow_intensity: clamp01(Number(formData.get("glowIntensity"))),
    parallax_intensity: clamp01(Number(formData.get("parallaxIntensity"))),
    mobile_preset: MOBILE_PRESETS.includes(mobilePreset as MobilePreset)
      ? mobilePreset
      : "balanced",
    closing_button_delay_seconds: closingButtonDelaySeconds,
    updated_at: new Date().toISOString(),
  };

  const supabase = createServiceRoleClient();
  const { data: existing } = await supabase.from("site_settings").select("id").maybeSingle();

  const { error } = existing
    ? await supabase.from("site_settings").update(values).eq("id", existing.id)
    : await supabase.from("site_settings").insert(values);

  if (error) return { error: "Não foi possível salvar as configurações." };

  revalidatePath("/admin");
  revalidatePath("/", "layout");
  return { success: true };
}

// Assinatura fixa exigida por useActionState — nenhum dos dois parâmetros é
// necessário aqui (a ação sempre grava os mesmos valores padrão).
/* eslint-disable @typescript-eslint/no-unused-vars */
export async function resetSiteSettingsToDefaultsAction(
  _prevState: ActionState,
  _formData: FormData
): Promise<ActionState> {
  /* eslint-enable @typescript-eslint/no-unused-vars */
  await requireAdmin();

  const values = {
    experience_active: DEFAULT_SETTINGS.experienceActive,
    allow_new_sessions: DEFAULT_SETTINGS.allowNewSessions,
    maintenance_mode: DEFAULT_SETTINGS.maintenanceMode,
    maintenance_message: DEFAULT_SETTINGS.maintenanceMessage,
    animations_enabled: DEFAULT_SETTINGS.animationsEnabled,
    particles_enabled: DEFAULT_SETTINGS.particlesEnabled,
    background_music_enabled: DEFAULT_SETTINGS.backgroundMusicEnabled,
    particle_density: DEFAULT_SETTINGS.particleDensity,
    glow_intensity: DEFAULT_SETTINGS.glowIntensity,
    parallax_intensity: DEFAULT_SETTINGS.parallaxIntensity,
    mobile_preset: DEFAULT_SETTINGS.mobilePreset,
    closing_button_delay_seconds: DEFAULT_SETTINGS.closingButtonDelaySeconds,
    updated_at: new Date().toISOString(),
  };

  const supabase = createServiceRoleClient();
  const { data: existing } = await supabase.from("site_settings").select("id").maybeSingle();

  const { error } = existing
    ? await supabase.from("site_settings").update(values).eq("id", existing.id)
    : await supabase.from("site_settings").insert(values);

  if (error) return { error: "Não foi possível restaurar os padrões." };

  revalidatePath("/admin");
  revalidatePath("/", "layout");
  return { success: true };
}
