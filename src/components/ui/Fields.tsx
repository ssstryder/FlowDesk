import { useId, type InputHTMLAttributes, type ReactNode, type Ref, type SelectHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

interface TextProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "value"> {
  value: string;
  onChange: (value: string) => void;
  ref?: Ref<HTMLInputElement>;
}
export const TextInput = ({ value, onChange, className, ...rest }: TextProps) => (
  <input
    className={cn("field", className)}
    value={value}
    onChange={(e) => onChange(e.target.value)}
    spellCheck={false}
    autoComplete="off"
    {...rest}
  />
);

interface NumberProps {
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  label: string;
  unit?: string;
  disabled?: boolean;
}
/** Uncontrolled while typing; commits a clamped value on blur or Enter. */
export function NumberInput({ value, onChange, min, max, step = 1, label, unit, disabled }: NumberProps) {
  const commit = (el: HTMLInputElement) => {
    const parsed = Number(el.value);
    const next = el.value.trim() === "" || Number.isNaN(parsed) ? value : Math.min(max, Math.max(min, parsed));
    el.value = String(next);
    if (next !== value) onChange(next);
  };
  return (
    <span className="inline-flex items-center gap-2">
      <input
        key={value}
        type="number"
        className="field w-24 text-right tabular-nums"
        aria-label={label}
        defaultValue={value}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        onBlur={(e) => commit(e.currentTarget)}
        onKeyDown={(e) => e.key === "Enter" && commit(e.currentTarget)}
      />
      {unit && <span className="text-text2">{unit}</span>}
    </span>
  );
}

export interface Option<V extends string = string> {
  value: V;
  label: string;
  disabled?: boolean;
}
interface SelectProps<V extends string> extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "onChange" | "value"> {
  value: V;
  options: readonly Option<V>[];
  onChange: (value: V) => void;
  label: string;
}
export const Select = <V extends string>({ value, options, onChange, label, className, ...rest }: SelectProps<V>) => (
  <select
    className={cn("field max-w-full", className)}
    aria-label={label}
    value={value}
    onChange={(e) => onChange(e.target.value as V)}
    {...rest}
  >
    {options.map((o) => (
      <option key={o.value} value={o.value} disabled={o.disabled}>
        {o.label}
      </option>
    ))}
  </select>
);

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
}
export const Switch = ({ checked, onChange, label, disabled }: SwitchProps) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className={cn(
      "relative h-[20px] w-[34px] shrink-0 rounded-full border transition disabled:opacity-40",
      checked ? "border-transparent bg-accent" : "border-line-strong bg-active",
    )}
  >
    <span
      className={cn(
        "absolute top-[1px] left-[1px] size-[16px] rounded-full bg-white shadow transition-transform",
        checked && "translate-x-[14px]",
      )}
    />
  </button>
);

export function Checkbox({
  checked,
  onChange,
  children,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  children: ReactNode;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <span className={cn("inline-flex items-start gap-2", disabled && "opacity-50")}>
      <input
        id={id}
        type="checkbox"
        className="mt-[3px] size-[14px] shrink-0 accent-[var(--accent)]"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      <label htmlFor={id}>{children}</label>
    </span>
  );
}

interface SliderProps {
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  label: string;
  format?: (v: number) => string;
  disabled?: boolean;
}
export const Slider = ({ value, onChange, min, max, step = 1, label, format, disabled }: SliderProps) => (
  <span className="inline-flex items-center gap-3">
    <input
      type="range"
      className="range w-44 disabled:opacity-40"
      style={{ "--fill": `${((value - min) / (max - min)) * 100}%` } as React.CSSProperties}
      aria-label={label}
      aria-valuetext={format?.(value)}
      min={min}
      max={max}
      step={step}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(Number(e.target.value))}
    />
    <span className="w-12 text-right text-text2 tabular-nums">{format ? format(value) : value}</span>
  </span>
);
