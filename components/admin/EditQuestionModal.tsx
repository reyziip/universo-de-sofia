"use client";

import { useActionState } from "react";
import { AdminCardShell } from "./AdminCardShell";
import { Modal } from "./Modal";
import { useModalAction } from "./useModalAction";
import { updateQuestionAction, setQuestionAnswerAction } from "@/app/admin/(protected)/actions";
import { initialActionState } from "@/lib/admin/actionState";
import { inputClass, labelClass, submitClass } from "./formStyles";

type QuestionRow = {
  id: string;
  order_index: number;
  prompt: string;
  options: { id: string; label: string }[];
};

export function EditQuestionModal({ question, index }: { question: QuestionRow; index: number }) {
  const { open, setOpen, state, formAction, pending } = useModalAction(updateQuestionAction);
  const [answerState, answerAction, answerPending] = useActionState(
    setQuestionAnswerAction,
    initialActionState
  );

  return (
    <>
      <AdminCardShell
        eyebrow={`Pergunta ${question.order_index}`}
        title={question.prompt || "Sem enunciado definido"}
        onEdit={() => setOpen(true)}
        index={index}
      />

      <Modal open={open} onClose={() => setOpen(false)} title={`Pergunta ${question.order_index}`}>
        <form action={formAction} className="flex flex-col gap-3">
          <input type="hidden" name="id" value={question.id} />
          <label className={labelClass}>
            Pergunta
            <textarea name="prompt" defaultValue={question.prompt} rows={2} className={inputClass} />
          </label>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {["a", "b", "c", "d"].map((optionId) => (
              <label key={optionId} className={labelClass}>
                Alternativa {optionId.toUpperCase()}
                <input
                  name={`option_${optionId}`}
                  defaultValue={question.options.find((o) => o.id === optionId)?.label ?? ""}
                  className={inputClass}
                />
              </label>
            ))}
          </div>
          {state.error && <p className="font-sans text-sm text-rose">{state.error}</p>}
          <button type="submit" disabled={pending} className={submitClass}>
            {pending ? "Salvando..." : "Salvar pergunta"}
          </button>
        </form>

        <form
          action={answerAction}
          className="mt-5 flex items-end gap-3 border-t border-silver/10 pt-4"
        >
          <input type="hidden" name="id" value={question.id} />
          <label className={labelClass}>
            Definir nova resposta correta
            <select name="correctOptionId" className={inputClass} defaultValue="">
              <option value="" disabled>
                escolher...
              </option>
              <option value="a">A</option>
              <option value="b">B</option>
              <option value="c">C</option>
              <option value="d">D</option>
            </select>
          </label>
          <button
            type="submit"
            disabled={answerPending}
            className="rounded-full border border-silver/30 px-4 py-2 font-sans text-sm text-ivory transition duration-150 hover:border-lilac active:scale-95 disabled:opacity-50 disabled:active:scale-100"
          >
            {answerPending ? "Aplicando..." : "Aplicar"}
          </button>
        </form>
        {answerState.error && (
          <p className="mt-2 font-sans text-sm text-rose">{answerState.error}</p>
        )}
        {answerState.success && (
          <p className="mt-2 font-sans text-sm text-lilac">Resposta atualizada.</p>
        )}
      </Modal>
    </>
  );
}
