"use client";

import { AdminCardShell } from "./AdminCardShell";
import { Modal } from "./Modal";
import { useModalAction } from "./useModalAction";
import { updateExperienceAction } from "@/app/admin/(protected)/actions";
import { inputClass, labelClass, submitClass } from "./formStyles";

type ExperienceRow = {
  main_photo_url: string | null;
  background_music_url: string | null;
};

export function EditExperienceModal({ experience }: { experience: ExperienceRow | null }) {
  const { open, setOpen, state, formAction, pending } = useModalAction(updateExperienceAction);

  return (
    <>
      <AdminCardShell
        eyebrow="Geral"
        title="Experiência"
        preview={experience?.main_photo_url ? "Foto principal definida" : "Sem foto principal ainda"}
        onEdit={() => setOpen(true)}
        index={0}
      />

      <Modal open={open} onClose={() => setOpen(false)} title="Experiência geral">
        <form action={formAction} className="flex flex-col gap-3">
          <label className={labelClass}>
            Fotografia principal (URL)
            <input
              name="mainPhotoUrl"
              defaultValue={experience?.main_photo_url ?? ""}
              className={inputClass}
            />
          </label>
          <label className={labelClass}>
            Música de fundo (URL, vazio = desativada)
            <input
              name="backgroundMusicUrl"
              defaultValue={experience?.background_music_url ?? ""}
              className={inputClass}
            />
          </label>
          {state.error && <p className="font-sans text-sm text-rose">{state.error}</p>}
          <button type="submit" disabled={pending} className={submitClass}>
            {pending ? "Salvando..." : "Salvar"}
          </button>
        </form>
      </Modal>
    </>
  );
}
