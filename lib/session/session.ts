import type { NextRequest } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";

export const SESSION_COOKIE_NAME = "sofia_session";

export type Session = {
  id: string;
  current_chapter: number;
  correct_answers: number;
  unlocked_pieces: number[];
  unlocked_gifts: number[];
  helena_unlocked: boolean;
  laura_unlocked: boolean;
  nasa_selected_item_id: string | null;
  final_photo_unlocked: boolean;
  final_letter_unlocked: boolean;
};

const SESSION_COLUMNS =
  "id, current_chapter, correct_answers, unlocked_pieces, unlocked_gifts, helena_unlocked, laura_unlocked, nasa_selected_item_id, final_photo_unlocked, final_letter_unlocked";

export async function getSessionById(
  supabase: SupabaseClient,
  sessionId: string
): Promise<Session | null> {
  const { data, error } = await supabase
    .from("sessions")
    .select(SESSION_COLUMNS)
    .eq("id", sessionId)
    .maybeSingle();

  if (error) throw error;
  return data as Session | null;
}

/**
 * Cria uma sessão nova — usada para qualquer visitante que chegue ao site
 * sem cookie de sessão ainda (ver proxy.ts). O acesso é público: não há
 * convite nem token envolvido, só as senhas dos capítulos/presentes/carta
 * e a senha de admin (engrenagem), que continuam funcionando à parte.
 */
export async function createAnonymousSession(supabase: SupabaseClient): Promise<Session> {
  const { data: created, error } = await supabase
    .from("sessions")
    .insert({})
    .select(SESSION_COLUMNS)
    .single();

  if (error || !created) {
    throw error ?? new Error("Falha ao criar sessão.");
  }

  return created as Session;
}

/**
 * Lê o cookie de sessão da requisição e carrega a sessão correspondente.
 * Retorna null se o cookie não existir ou a sessão não existir mais
 * (ex.: banco resetado) — o chamador deve responder 401 nesse caso.
 */
export async function requireSession(
  request: NextRequest,
  supabase: SupabaseClient
): Promise<Session | null> {
  const sessionId = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!sessionId) return null;
  return getSessionById(supabase, sessionId);
}
