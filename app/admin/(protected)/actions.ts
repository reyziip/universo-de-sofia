"use server";

import { randomInt } from "crypto";
import { revalidatePath } from "next/cache";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/session/adminAuth";
import { hashCode } from "@/lib/crypto/code";
import { ActionState } from "@/lib/admin/actionState";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sem 0/O/1/I

function randomBlock(length: number): string {
  let block = "";
  for (let i = 0; i < length; i++) {
    block += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  }
  return block;
}

export type CodeActionState = { code?: string; error?: string };

export async function rotateGiftCodeAction(
  _prevState: CodeActionState,
  formData: FormData
): Promise<CodeActionState> {
  await requireAdmin();

  const giftNumber = Number(formData.get("giftNumber"));
  const code = `SOF${giftNumber}-${randomBlock(4)}-${randomBlock(4)}`;

  const supabase = createServiceRoleClient();
  const { error } = await supabase
    .from("gifts")
    .update({ code_hash: hashCode(code) })
    .eq("gift_number", giftNumber);

  if (error) return { error: "Não foi possível gerar o novo código." };

  revalidatePath("/admin");
  return { code };
}

export async function updateGiftContentAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireAdmin();

  const giftNumber = Number(formData.get("giftNumber"));
  const supabase = createServiceRoleClient();

  const { error } = await supabase
    .from("gifts")
    .update({
      clue: String(formData.get("clue") ?? ""),
      location: String(formData.get("location") ?? "") || null,
      responsible_person: String(formData.get("responsiblePerson") ?? "") || null,
      message_after_unlock: String(formData.get("messageAfterUnlock") ?? ""),
    })
    .eq("gift_number", giftNumber);

  if (error) return { error: "Não foi possível salvar o presente." };

  revalidatePath("/admin");
  return { success: true };
}

export async function updatePillarAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireAdmin();

  const pillar = String(formData.get("pillar"));
  const supabase = createServiceRoleClient();

  const { error } = await supabase
    .from("pillar_messages")
    .update({
      message: String(formData.get("message") ?? ""),
      photo_url: String(formData.get("photoUrl") ?? "") || null,
      video_url: String(formData.get("videoUrl") ?? "") || null,
      audio_url: String(formData.get("audioUrl") ?? "") || null,
    })
    .eq("pillar", pillar);

  if (error) return { error: "Não foi possível salvar." };

  revalidatePath("/admin");
  return { success: true };
}

export async function updateLetterAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireAdmin();

  const supabase = createServiceRoleClient();
  const { data: existing } = await supabase.from("final_letters").select("id").maybeSingle();

  const values = {
    image_url: String(formData.get("imageUrl") ?? "") || null,
    transcript: String(formData.get("transcript") ?? ""),
  };

  const { error } = existing
    ? await supabase.from("final_letters").update(values).eq("id", existing.id)
    : await supabase.from("final_letters").insert(values);

  if (error) return { error: "Não foi possível salvar a carta." };

  revalidatePath("/admin");
  return { success: true };
}

export async function updateExperienceAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireAdmin();

  const supabase = createServiceRoleClient();
  const { data: existing } = await supabase.from("experiences").select("id").maybeSingle();

  const values = {
    main_photo_url: String(formData.get("mainPhotoUrl") ?? "") || null,
    background_music_url: String(formData.get("backgroundMusicUrl") ?? "") || null,
  };

  const { error } = existing
    ? await supabase.from("experiences").update(values).eq("id", existing.id)
    : await supabase.from("experiences").insert(values);

  if (error) return { error: "Não foi possível salvar." };

  revalidatePath("/admin");
  return { success: true };
}

export async function updateNasaItemAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireAdmin();

  const id = String(formData.get("id"));
  const supabase = createServiceRoleClient();
  const yearValue = String(formData.get("year") ?? "").trim();

  const { error } = await supabase
    .from("nasa_items")
    .update({
      image_url: String(formData.get("imageUrl") ?? ""),
      object_name: String(formData.get("objectName") ?? ""),
      year: yearValue ? Number(yearValue) : null,
      description: String(formData.get("description") ?? ""),
      credit: String(formData.get("credit") ?? ""),
      source_url: String(formData.get("sourceUrl") ?? ""),
    })
    .eq("id", id);

  if (error) return { error: "Não foi possível salvar o item." };

  revalidatePath("/admin");
  return { success: true };
}

export async function updateQuestionAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireAdmin();

  const id = String(formData.get("id"));
  const supabase = createServiceRoleClient();

  const options = ["a", "b", "c", "d"].map((optionId) => ({
    id: optionId,
    label: String(formData.get(`option_${optionId}`) ?? ""),
  }));

  const { error } = await supabase
    .from("questions")
    .update({
      prompt: String(formData.get("prompt") ?? ""),
      options,
    })
    .eq("id", id);

  if (error) return { error: "Não foi possível salvar a pergunta." };

  revalidatePath("/admin/questions");
  return { success: true };
}

export async function setQuestionAnswerAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireAdmin();

  const id = String(formData.get("id"));
  const correctOptionId = String(formData.get("correctOptionId"));

  if (!correctOptionId) return { error: "Escolha uma alternativa." };

  const supabase = createServiceRoleClient();
  const { error } = await supabase
    .from("questions")
    .update({ answer_hash: hashCode(correctOptionId) })
    .eq("id", id);

  if (error) return { error: "Não foi possível definir a resposta." };

  revalidatePath("/admin/questions");
  return { success: true };
}
