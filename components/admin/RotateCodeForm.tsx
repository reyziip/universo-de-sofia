"use client";

import { useActionState } from "react";
import { rotateGiftCodeAction, CodeActionState } from "@/app/admin/(protected)/actions";

const initialState: CodeActionState = {};

export function RotateCodeForm({ giftNumber }: { giftNumber: number }) {
  const [state, formAction, pending] = useActionState(rotateGiftCodeAction, initialState);

  return (
    <div className="flex flex-col gap-2">
      <form action={formAction}>
        <input type="hidden" name="giftNumber" value={giftNumber} />
        <button
          type="submit"
          disabled={pending}
          className="rounded-full border border-silver/30 px-4 py-1.5 font-sans text-sm text-ivory transition duration-150 hover:border-lilac active:scale-95 disabled:opacity-50 disabled:active:scale-100"
        >
          {pending ? "Gerando..." : "Gerar novo código"}
        </button>
      </form>

      {state.error && <p className="font-sans text-xs text-rose">{state.error}</p>}
      {state.code && (
        <p className="font-sans text-xs text-lilac">
          Novo código (só aparece uma vez): <span className="select-all font-mono">{state.code}</span>
        </p>
      )}
    </div>
  );
}
