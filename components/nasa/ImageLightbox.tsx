"use client";

import { useEffect } from "react";
import { motion } from "framer-motion";
import { useIsMobile } from "@/lib/hooks/useIsMobile";

export type LightboxItem = {
  id: string;
  image_url: string;
  object_name: string;
  year: number | null;
  description: string;
  credit: string;
};

type ImageLightboxProps = {
  item: LightboxItem;
  isSelected: boolean;
  saving: boolean;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSelect: () => void;
};

export function ImageLightbox({
  item,
  isSelected,
  saving,
  onClose,
  onPrev,
  onNext,
  onSelect,
}: ImageLightboxProps) {
  const isMobile = useIsMobile();

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowRight") onNext();
      if (event.key === "ArrowLeft") onPrev();
    }

    document.addEventListener("keydown", handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose, onNext, onPrev]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className={`fixed inset-0 z-50 flex items-center justify-center bg-night/92 px-4 py-10 ${
        isMobile ? "" : "backdrop-blur-sm"
      }`}
      onClick={onClose}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Fechar"
        className="absolute top-4 right-4 sm:top-6 sm:right-6 text-ivory/60 hover:text-ivory text-3xl leading-none transition duration-150 active:scale-90"
      >
        &times;
      </button>

      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          onPrev();
        }}
        aria-label="Imagem anterior"
        className="absolute left-2 sm:left-6 text-ivory/40 hover:text-ivory text-4xl px-2 py-4 transition duration-150 active:scale-90"
      >
        ‹
      </button>
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          onNext();
        }}
        aria-label="Próxima imagem"
        className="absolute right-2 sm:right-6 text-ivory/40 hover:text-ivory text-4xl px-2 py-4 transition duration-150 active:scale-90"
      >
        ›
      </button>

      <motion.div
        key={item.id}
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.25 }}
        className="flex flex-col items-center gap-5 max-w-3xl w-full max-h-full"
        onClick={(event) => event.stopPropagation()}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={item.image_url}
          alt={item.object_name}
          className="max-h-[62vh] w-auto max-w-full rounded-xl object-contain border border-silver/10 shadow-2xl shadow-black/50"
        />

        <div className="text-center max-w-xl">
          <div className="flex items-center justify-center gap-2 mb-3">
            <h2 className="font-display text-2xl text-ivory">{item.object_name}</h2>
            {item.year && (
              <span className="rounded-full border border-periwinkle/40 px-2 py-0.5 text-[11px] font-sans text-periwinkle">
                {item.year}
              </span>
            )}
          </div>
          <p className="font-sans text-sm text-silver/90 leading-relaxed mb-2">
            {item.description}
          </p>
          <p className="font-sans text-xs italic text-silver/50 mb-5">{item.credit}</p>

          <button
            type="button"
            onClick={onSelect}
            disabled={saving}
            className={`text-xs font-sans tracking-wide rounded-full px-5 py-2 border transition duration-150 active:scale-95 disabled:opacity-40 disabled:active:scale-100 ${
              isSelected
                ? "border-lilac bg-lilac text-night"
                : "border-silver/30 text-ivory hover:border-lilac hover:text-lilac"
            }`}
          >
            {isSelected ? "Escolhida" : "Escolher esta"}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
