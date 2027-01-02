import { ChevronDown } from "lucide-react";
import React from "react";

export interface CompactSelectOption {
  value: string;
  label: string;
}

interface CompactSelectProps {
  value: string;
  displayLabel: string;
  ariaLabel: string;
  isActive?: boolean;
  options: readonly CompactSelectOption[];
  onChange: (value: string) => void;
  className?: string;
}

/** Accessible native select styled as a compact pill control matching the QueroCasa Design System. */
const CompactSelect: React.FC<CompactSelectProps> = ({
  value,
  displayLabel,
  ariaLabel,
  isActive = false,
  options,
  onChange,
  className = "",
}) => {
  return (
    <div
      className={`relative inline-flex h-[44px] min-h-[44px] min-w-0 items-center justify-between gap-1.5 xl:gap-1 min-[1400px]:gap-1.5 rounded-token-sm border px-2.5 xl:px-1.5 min-[1400px]:px-2.5 text-[14px] xl:text-[12.5px] min-[1400px]:text-[14px] transition-colors focus-within:ring-2 focus-within:ring-[var(--color-brand-primary)] ${
        isActive
          ? "border-[var(--color-brand-primary)] bg-[var(--color-brand-primary-soft)] text-[var(--color-brand-primary)] font-medium"
          : "border-[var(--color-border-default)] bg-[var(--color-bg-subtle)] text-[var(--color-text-primary)] font-normal hover:bg-[var(--color-bg-page)]"
      } ${className}`}
    >
      <span className="truncate whitespace-nowrap pointer-events-none">
        {displayLabel}
      </span>
      <ChevronDown
        className={`h-4 w-4 xl:h-3.5 xl:w-3.5 min-[1400px]:h-4 min-[1400px]:w-4 shrink-0 pointer-events-none ${
          isActive
            ? "text-[var(--color-brand-primary)]"
            : "text-[var(--color-text-secondary)]"
        }`}
        aria-hidden="true"
      />
      <select
        aria-label={ariaLabel}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0 bg-[var(--color-bg-surface)] text-[var(--color-text-primary)]"
      >
        {options.map((opt) => (
          <option
            key={opt.value}
            value={opt.value}
            className="bg-[var(--color-bg-surface)] text-[var(--color-text-primary)]"
          >
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
};

export default CompactSelect;
