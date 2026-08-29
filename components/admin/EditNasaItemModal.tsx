"use client";

import { AdminCardShell } from "./AdminCardShell";
import { Modal } from "./Modal";
import { useModalAction } from "./useModalAction";
import { updateNasaItemAction } from "@/app/admin/(protected)/actions";
import { inputClass, labelClass, submitClass } from "./formStyles";

type NasaItemRow = {
  id: string;
  order_index: number;
  image_url: string;
  object_name: string;
  year: number | null;
  description: string;
  credit: string;
  source_url: string;
};

export function EditNasaItemModal({ item, index }: { item: NasaItemRow; index: number }) {
  const { open, setOpen, state, formAction, pending } = useModalAction(updateNasaItemAction);

  return (
    <>
      <AdminCardShell
        eyebrow={`Item ${item.order_index}`}
        title={item.object_name || "Sem nome definido"}
        preview={item.description || "Sem descrição definida ainda."}
        onEdit={() => setOpen(true)}
        index={index}
      />

      <Modal open={open} onClose={() => setOpen(false)} title={`Item ${item.order_index} — NASA`}>
        <form action={formAction} className="flex flex-col gap-3">
          <input type="hidden" name="id" value={item.id} />
          <label className={labelClass}>
            Imagem (URL)
            <input name="imageUrl" defaultValue={item.image_url} className={inputClass} />
          </label>
          <label className={labelClass}>
            Objeto
            <input name="objectName" defaultValue={item.object_name} className={inputClass} />
          </label>
          <label className={labelClass}>
            Ano
            <input name="year" defaultValue={item.year ?? ""} className={inputClass} />
          </label>
          <label className={labelClass}>
            Descrição
            <textarea
              name="description"
              defaultValue={item.description}
              rows={2}
              className={inputClass}
            />
          </label>
          <label className={labelClass}>
            Crédito
            <input name="credit" defaultValue={item.credit} className={inputClass} />
          </label>
          <label className={labelClass}>
            Link da fonte
            <input name="sourceUrl" defaultValue={item.source_url} className={inputClass} />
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
