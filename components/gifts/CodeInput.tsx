"use client";

import { ChangeEvent, FormEvent, useState } from "react";
import { Button } from "@/components/ui/Button";

type CodeInputProps = {
  onSubmit: (code: string) => Promise<{ correct: boolean; warning?: string }>;
};

/**
 * Os códigos dos presentes seguem sempre o formato XXXX-XXXX-XXXX (12
 * letras/números). Aqui a pessoa só digita letras e números — maiúsculas
 * e os traços são preenchidos sozinhos.
 */
function formatCode(raw: string): string {
  const clean = raw
    .replace(/[^a-zA-Z0-9]/g, "")
    .toUpperCase()
    .slice(0, 12);

  return [clean.slice(0, 4), clean.slice(4, 8), clean.slice(8, 12)]
    .filter(Boolean)
    .join("-");
}

export function CodeInput({ onSubmit }: CodeInputProps) {
  const [value, setValue] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<"incorrect" | null>(null);
  const [warning, setWarning] = useState<string | null>(null);

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    setValue(formatCode(event.target.value));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!value.trim() || submitting) return;

    setSubmitting(true);
    setFeedback(null);
    setWarning(null);

    const result = await onSubmit(value.trim());

    setSubmitting(false);

    if (!result.correct) {
      setFeedback("incorrect");
      if (result.warning) setWarning(result.warning);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col items-center gap-3 w-full max-w-sm">
      <input
        type="text"
        inputMode="text"
        autoCapitalize="characters"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        value={value}
        onChange={handleChange}
        placeholder="XXXX-XXXX-XXXX"
        maxLength={14}
        disabled={submitting}
        className="w-full rounded-xl border border-silver/20 bg-deep-purple/40 px-4 py-3 text-center font-sans tracking-widest text-ivory placeholder:text-silver/50 focus:border-lilac focus:outline-none min-h-[48px]"
      />

      {feedback === "incorrect" && (
        <p className="font-sans text-sm text-rose">Código incorreto. Tente novamente.</p>
      )}
      {warning && <p className="font-sans text-sm text-rose">{warning}</p>}

      <Button type="submit" disabled={!value.trim() || submitting}>
        Confirmar
      </Button>
    </form>
  );
}
