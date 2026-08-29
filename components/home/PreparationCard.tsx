import { GlassCard } from "@/components/ui/GlassCard";

type PreparationCardProps = {
  icon: string;
  title: string;
  items: string[];
  footer?: string;
};

/**
 * Cartão de instruções (fones, tempo, atenção aos detalhes) — usado tanto
 * na Tela 1 (versão curta) quanto na tela "Antes de começar" (versão longa).
 */
export function PreparationCard({ icon, title, items, footer }: PreparationCardProps) {
  return (
    <GlassCard>
      <div className="flex flex-col items-center gap-4 text-center">
        <p className="flex items-center gap-2 font-manrope text-sm text-text-warm">
          <span className="text-lg" aria-hidden>
            {icon}
          </span>
          {title}
        </p>
        <ul className="flex flex-col gap-2">
          {items.map((item) => (
            <li
              key={item}
              className="flex items-start gap-2 font-manrope text-sm text-text-lavender/85"
            >
              <span className="mt-1 text-[10px] text-lilac" aria-hidden>
                ✦
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
        {footer && (
          <p className="mt-1 font-manrope text-sm italic text-text-warm/70">{footer}</p>
        )}
      </div>
    </GlassCard>
  );
}
