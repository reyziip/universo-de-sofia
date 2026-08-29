"use client";

import { AdminCardShell } from "./AdminCardShell";
import { Modal } from "./Modal";
import { useModalAction } from "./useModalAction";
import { updatePillarAction } from "@/app/admin/(protected)/actions";
import { inputClass, labelClass, submitClass } from "./formStyles";

type PillarRow = {
  pillar: string;
  message: string | null;
  photo_url: string | null;
  video_url: string | null;
  audio_url: string | null;
};

export function EditPillarModal({ pillar, index }: { pillar: PillarRow; index: number }) {
  const { open, setOpen, state, formAction, pending } = useModalAction(updatePillarAction);

  return (
    <>
      <AdminCardShell
        eyebrow="Pilar"
        title={pillar.pillar.charAt(0).toUpperCase() + pillar.pillar.slice(1)}
        preview={pillar.message || "Sem mensagem definida ainda."}
        onEdit={() => setOpen(true)}
        index={index}
      />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={pillar.pillar.charAt(0).toUpperCase() + pillar.pillar.slice(1)}
      >
        <form action={formAction} className="flex flex-col gap-3">
          <input type="hidden" name="pillar" value={pillar.pillar} />
          <label className={labelClass}>
            Mensagem
            <textarea
              name="message"
              defaultValue={pillar.message ?? ""}
              rows={3}
              className={inputClass}
            />
          </label>
          <label className={labelClass}>
            Foto (URL)
            <input name="photoUrl" defaultValue={pillar.photo_url ?? ""} className={inputClass} />
          </label>
          <label className={labelClass}>
            Vídeo (URL)
            <input name="videoUrl" defaultValue={pillar.video_url ?? ""} className={inputClass} />
          </label>
          <label className={labelClass}>
            Áudio (URL)
            <input name="audioUrl" defaultValue={pillar.audio_url ?? ""} className={inputClass} />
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
