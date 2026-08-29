/**
 * Linha ornamental fina com uma estrela central — divisor discreto usado
 * sob o título principal e ao redor de títulos de seção na abertura.
 */
export function TitleFlourish({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-3 text-text-lavender/50 ${className}`} aria-hidden>
      <span className="h-px w-10 bg-gradient-to-r from-transparent to-text-lavender/40 sm:w-16" />
      <span className="text-xs">✦</span>
      <span className="h-px w-10 bg-gradient-to-l from-transparent to-text-lavender/40 sm:w-16" />
    </div>
  );
}
