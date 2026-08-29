"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { ActionState, initialActionState } from "@/lib/admin/actionState";

/**
 * Liga um <form action={...}> a um modal: abre/fecha o modal e fecha
 * sozinho assim que uma submissão termina sem erro. Usa a transição de
 * `pending` (true → false) em vez de olhar só `state.success`, porque o
 * mesmo estado de sucesso pode se repetir entre duas edições seguidas e
 * useEffect não dispara de novo para um valor que não mudou.
 */
export function useModalAction(
  action: (state: ActionState, formData: FormData) => Promise<ActionState>
) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(action, initialActionState);
  const wasPending = useRef(pending);

  useEffect(() => {
    if (wasPending.current && !pending && !state.error) {
      setOpen(false);
    }
    wasPending.current = pending;
  }, [pending, state.error]);

  return { open, setOpen, state, formAction, pending };
}
