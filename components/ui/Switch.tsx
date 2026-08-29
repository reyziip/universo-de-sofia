type SwitchProps = {
  name?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
};

/**
 * Interruptor ON/OFF padrão do painel de configurações — um
 * `<input type="checkbox">` nativo por baixo (foco/teclado/leitor de tela
 * de graça), só com a aparência de trilho + bolinha.
 */
export function Switch({ name, checked, onChange, label, description, disabled }: SwitchProps) {
  return (
    <label
      className={`flex items-center justify-between gap-4 py-2 ${disabled ? "opacity-50" : "cursor-pointer"}`}
    >
      <span className="flex flex-col gap-0.5">
        <span className="font-sans text-sm text-ivory">{label}</span>
        {description && (
          <span className="font-sans text-xs text-silver/60">{description}</span>
        )}
      </span>

      <span className="relative inline-flex shrink-0 items-center">
        <input
          type="checkbox"
          name={name}
          checked={checked}
          disabled={disabled}
          onChange={(event) => onChange(event.target.checked)}
          className="peer sr-only"
        />
        <span
          aria-hidden
          className={`h-6 w-11 rounded-full border transition-colors duration-150 ${
            checked ? "border-lilac bg-lilac" : "border-silver/30 bg-night"
          } peer-focus-visible:ring-2 peer-focus-visible:ring-lilac/60 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-night`}
        />
        <span
          aria-hidden
          className={`absolute left-0.5 h-5 w-5 rounded-full bg-ivory shadow transition-transform duration-150 ${
            checked ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </span>
    </label>
  );
}
