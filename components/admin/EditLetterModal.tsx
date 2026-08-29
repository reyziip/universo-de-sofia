"use client";

import { AdminCardShell } from "./AdminCardShell";
import { Modal } from "./Modal";
import { useModalAction } from "./useModalAction";
import { updateLetterAction } from "@/app/admin/(protected)/actions";
import { inputClass, labelClass, submitClass } from "./formStyles";

type LetterRow = {
  image_url: string | null;
  transcript: string | null;
};

export function EditLetterModal({ letter, index }: { letter: LetterRow | null; index: number }) {
  const { open, setOpen, state, formAction, pending } = useModalAction(updateLetterAction);

  return (
    <>
      <AdminCardShell
        eyebrow="Encerramento"
        title="Carta final"
        preview={letter?.transcript || "Sem transcrição definida ainda."}
        onEdit={() => setOpen(true)}
        index={index}
      />

      <Modal open={open} onClose={() => setOpen(false)} title="Carta final">
        <form action={formAction} className="flex flex-col gap-3">
          <label className={labelClass}>
            Imagem da carta (URL)
            <input name="imageUrl" defaultValue={letter?.image_url ?? ""} className={inputClass} />
          </label>
          <label className={labelClass}>
            Transcrição
            <textarea
              name="transcript"
              defaultValue={letter?.transcript ?? ""}
              rows={6}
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
