"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Button } from "@/components/ui/Button";
import { useIsMobile } from "@/lib/hooks/useIsMobile";

export type QuestionOption = {
  id: string;
  label: string;
};

type QuestionCardProps = {
  prompt: string;
  options: QuestionOption[];
  onSubmit: (optionId: string) => Promise<{ correct: boolean; warning?: string }>;
};

export function QuestionCard({ prompt, options, onSubmit }: QuestionCardProps) {
  const reduceMotion = useReducedMotion();
  const isMobile = useIsMobile();
  const [selected, setSelected] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<"correct" | "incorrect" | null>(null);
  const [warning, setWarning] = useState<string | null>(null);

  async function handleSubmit() {
    if (!selected || submitting) return;
    setSubmitting(true);
    setWarning(null);

    const result = await onSubmit(selected);

    setSubmitting(false);
    setFeedback(result.correct ? "correct" : "incorrect");
    if (result.warning) setWarning(result.warning);
  }

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
      transition={{ duration: reduceMotion ? 0 : 0.3 }}
      className={`w-full max-w-md rounded-2xl border border-silver/20 bg-deep-purple/50 p-6 ${
        isMobile ? "" : "backdrop-blur-sm"
      }`}
    >
      <p className="font-display text-xl md:text-2xl text-ivory mb-6">{prompt}</p>

      <div className="flex flex-col gap-3">
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            disabled={submitting}
            onClick={() => setSelected(option.id)}
            className={`appearance-none rounded-xl border px-4 py-3 text-left font-sans transition duration-150 min-h-[48px] active:scale-[0.97] disabled:active:scale-100 ${
              selected === option.id
                ? "border-lilac bg-lilac/10 text-lilac"
                : "border-silver/20 text-ivory hover:border-periwinkle/60"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      {feedback && (
        <p
          className={`mt-4 text-sm font-sans ${
            feedback === "correct" ? "text-lilac" : "text-rose"
          }`}
        >
          {feedback === "correct" ? "Mais uma parte foi encontrada." : "Tente novamente."}
        </p>
      )}
      {warning && <p className="mt-1 text-sm font-sans text-rose">{warning}</p>}

      <div className="mt-6 flex justify-end">
        <Button disabled={!selected || submitting} onClick={handleSubmit}>
          Responder
        </Button>
      </div>
    </motion.div>
  );
}
