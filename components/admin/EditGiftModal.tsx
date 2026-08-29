"use client";

import { AdminCardShell } from "./AdminCardShell";
import { Modal } from "./Modal";
import { useModalAction } from "./useModalAction";
import { updateGiftContentAction } from "@/app/admin/(protected)/actions";
import { RotateCodeForm } from "./RotateCodeForm";
import { inputClass, labelClass, submitClass } from "./formStyles";

type GiftRow = {
  id: string;
  gift_number: number;
  responsible_person: string | null;
  clue: string;
  location: string | null;
  message_after_unlock: string;
};

export function EditGiftModal({ gift, index }: { gift: GiftRow; index: number }) {
  const { open, setOpen, state, formAction, pending } = useModalAction(updateGiftContentAction);

  return (
    <>
      <AdminCardShell
        eyebrow={`Presente ${gift.gift_number}`}
        title={gift.responsible_person || "Sem responsável definido"}
        preview={gift.clue || "Sem pista definida ainda."}
        onEdit={() => setOpen(true)}
        index={index}
      />

      <Modal open={open} onClose={() => setOpen(false)} title={`Presente ${gift.gift_number}`}>
        <form action={formAction} className="flex flex-col gap-3">
          <input type="hidden" name="giftNumber" value={gift.gift_number} />
          <label className={labelClass}>
            Responsável
            <input
              name="responsiblePerson"
              defaultValue={gift.responsible_person ?? ""}
              className={inputClass}
            />
          </label>
          <label className={labelClass}>
            Pista
            <textarea name="clue" defaultValue={gift.clue} rows={3} className={inputClass} />
          </label>
          <label className={labelClass}>
            Local (interno, nunca exibido antes da hora)
            <input name="location" defaultValue={gift.location ?? ""} className={inputClass} />
          </label>
          <label className={labelClass}>
            Mensagem após desbloquear
            <textarea
              name="messageAfterUnlock"
              defaultValue={gift.message_after_unlock}
              rows={2}
              className={inputClass}
            />
          </label>
          {state.error && <p className="font-sans text-sm text-rose">{state.error}</p>}
          <button type="submit" disabled={pending} className={submitClass}>
            {pending ? "Salvando..." : "Salvar"}
          </button>
        </form>

        <div className="mt-5 border-t border-silver/10 pt-4">
          <p className="mb-2 font-sans text-xs uppercase tracking-wide text-silver/50">
            Código de acesso
          </p>
          <RotateCodeForm giftNumber={gift.gift_number} />
        </div>
      </Modal>
    </>
  );
}
