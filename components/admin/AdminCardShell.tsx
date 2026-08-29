"use client";

import { motion } from "framer-motion";

type AdminCardShellProps = {
  eyebrow?: string;
  title: string;
  preview?: React.ReactNode;
  onEdit: () => void;
  editLabel?: string;
  index?: number;
};

export function AdminCardShell({
  eyebrow,
  title,
  preview,
  onEdit,
  editLabel = "Editar",
  index = 0,
}: AdminCardShellProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.05, 0.35), ease: "easeOut" }}
      whileHover={{ y: -2 }}
      className="flex flex-col gap-3 rounded-xl border border-silver/15 bg-deep-purple/40 p-4 transition-colors hover:border-lilac/40"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {eyebrow && (
            <p className="font-sans text-[10px] uppercase tracking-[0.2em] text-periwinkle/70">
              {eyebrow}
            </p>
          )}
          <h3 className="font-display text-base text-ivory">{title}</h3>
        </div>
        <button
          type="button"
          onClick={onEdit}
          className="shrink-0 rounded-full border border-silver/30 px-4 py-1.5 font-sans text-xs text-ivory transition duration-150 hover:border-lilac hover:text-lilac active:scale-95"
        >
          {editLabel}
        </button>
      </div>
      {preview && (
        <div className="line-clamp-2 font-sans text-sm text-silver/70">{preview}</div>
      )}
    </motion.div>
  );
}
