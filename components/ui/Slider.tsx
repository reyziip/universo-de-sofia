type SliderProps = {
  name?: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  label: string;
  description?: string;
  formatValue?: (value: number) => string;
};

/**
 * Controle deslizante padrão do painel de configurações — um
 * `<input type="range">` nativo, com o valor atual sempre visível ao lado
 * do rótulo (regra 24: "valores atuais visíveis").
 */
export function Slider({
  name,
  value,
  min,
  max,
  step = 0.05,
  onChange,
  label,
  description,
  formatValue = (v) => `${Math.round(v * 100)}%`,
}: SliderProps) {
  return (
    <div className="flex flex-col gap-1.5 py-2">
      <div className="flex items-center justify-between gap-4">
        <span className="font-sans text-sm text-ivory">{label}</span>
        <span className="font-sans text-xs tabular-nums text-lilac">{formatValue(value)}</span>
      </div>
      {description && <span className="font-sans text-xs text-silver/60">{description}</span>}
      <input
        type="range"
        name={name}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-deep-purple/60 accent-lilac focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lilac/60 focus-visible:ring-offset-2 focus-visible:ring-offset-night"
      />
    </div>
  );
}
