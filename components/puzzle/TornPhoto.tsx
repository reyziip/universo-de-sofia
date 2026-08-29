"use client";

import { motion, useReducedMotion } from "framer-motion";

type TornPhotoProps = {
  imageSrc: string;
  torn: boolean;
};

// Bordas irregulares e assimétricas, para não parecer um corte reto.
const LEFT_HALF_CLIP =
  "polygon(0% 0%, 52% 0%, 48% 8%, 55% 18%, 46% 30%, 53% 42%, 45% 55%, 52% 68%, 47% 82%, 54% 92%, 50% 100%, 0% 100%)";
const RIGHT_HALF_CLIP =
  "polygon(52% 0%, 100% 0%, 100% 100%, 50% 100%, 54% 92%, 47% 82%, 52% 68%, 45% 55%, 53% 42%, 46% 30%, 55% 18%, 48% 8%)";

export function TornPhoto({ imageSrc, torn }: TornPhotoProps) {
  const reduceMotion = useReducedMotion();
  const duration = reduceMotion ? 0 : 0.9;

  return (
    <div className="relative w-full max-w-md aspect-[5/4]">
      <motion.div
        className="absolute inset-0 overflow-hidden rounded-l-2xl"
        style={{
          clipPath: LEFT_HALF_CLIP,
          backgroundImage: `url(${imageSrc})`,
          backgroundSize: "cover",
        }}
        animate={{
          x: torn ? "-6%" : 0,
          rotate: torn ? -3 : 0,
        }}
        transition={{ duration, ease: "easeOut" }}
      />
      <motion.div
        className="absolute inset-0 overflow-hidden rounded-r-2xl"
        style={{
          clipPath: RIGHT_HALF_CLIP,
          backgroundImage: `url(${imageSrc})`,
          backgroundSize: "cover",
        }}
        animate={{
          x: torn ? "6%" : 0,
          rotate: torn ? 3 : 0,
        }}
        transition={{ duration, ease: "easeOut" }}
      />
      <motion.div
        className="pointer-events-none absolute inset-0 bg-night"
        initial={false}
        animate={{ opacity: torn ? 0.35 : 0 }}
        transition={{ duration, ease: "easeOut" }}
      />
    </div>
  );
}
