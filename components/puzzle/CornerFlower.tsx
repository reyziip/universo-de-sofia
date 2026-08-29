type CornerFlowerProps = {
  className?: string;
};

/**
 * Pequena flor de pervinca em traço fino — decoração discreta nos
 * cantos da moldura, nunca deve competir com a fotografia.
 */
export function CornerFlower({ className = "" }: CornerFlowerProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      aria-hidden
      fill="none"
      stroke="currentColor"
    >
      <g strokeWidth="0.8" opacity="0.55">
        <ellipse cx="32" cy="20" rx="7" ry="11" transform="rotate(0 32 20)" />
        <ellipse cx="32" cy="20" rx="7" ry="11" transform="rotate(72 32 32)" />
        <ellipse cx="32" cy="20" rx="7" ry="11" transform="rotate(144 32 32)" />
        <ellipse cx="32" cy="20" rx="7" ry="11" transform="rotate(216 32 32)" />
        <ellipse cx="32" cy="20" rx="7" ry="11" transform="rotate(288 32 32)" />
      </g>
      <circle cx="32" cy="32" r="2.4" strokeWidth="0.8" opacity="0.7" />
      <g strokeWidth="0.6" opacity="0.35">
        <path d="M32 44 Q28 52 20 54" />
        <path d="M26 47 Q24 49 21 49" />
        <path d="M32 46 Q34 53 40 56" />
      </g>
    </svg>
  );
}
