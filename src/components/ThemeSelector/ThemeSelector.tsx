import { Moon, Sparkles, Sun } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  applyThemePreference,
  getInitialTheme,
  ResolvedTheme,
  THEME_OPTIONS,
  ThemePreference,
} from "../../services/theme";

const ThemeSelector = () => {
  const [open, setOpen] = useState(false);
  const [preference, setPreference] = useState<ThemePreference>(
    () => getInitialTheme().preference
  );
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>(
    () => getInitialTheme().resolved
  );
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const selectTheme = (nextPreference: ThemePreference) => {
    const resolved = applyThemePreference(nextPreference);
    setPreference(nextPreference);
    setResolvedTheme(resolved);
    setOpen(false);
  };

  useEffect(() => {
    const resolved = applyThemePreference(preference);
    setResolvedTheme(resolved);
  }, [preference]);

  useEffect(() => {
    if (preference !== "system" || typeof window === "undefined" || !window.matchMedia) {
      return;
    }
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleMediaChange = () => {
      const resolved = applyThemePreference("system");
      setResolvedTheme(resolved);
    };
    mediaQuery.addEventListener("change", handleMediaChange);
    return () => mediaQuery.removeEventListener("change", handleMediaChange);
  }, [preference]);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const isDark = resolvedTheme === "dark";
  const TriggerIcon = isDark ? Sun : Moon;
  const triggerLabel = isDark ? "Claro" : "Escuro";

  const renderOptionIcon = (value: ThemePreference, isSelected: boolean) => {
    const colorClass = isSelected
      ? "text-[var(--color-brand-primary)]"
      : "text-[var(--color-text-secondary)]";
    if (value === "light") {
      return <Sun className={`h-4 w-4 shrink-0 ${colorClass}`} aria-hidden="true" />;
    }
    if (value === "dark") {
      return <Moon className={`h-4 w-4 shrink-0 ${colorClass}`} aria-hidden="true" />;
    }
    return <Sparkles className={`h-4 w-4 shrink-0 ${colorClass}`} aria-hidden="true" />;
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Selecionar tema (atual: ${
          THEME_OPTIONS.find((opt) => opt.value === preference)?.label ?? "Sistema"
        })`}
        className="inline-flex h-[44px] min-h-[44px] w-[44px] min-w-[44px] md:w-auto md:min-w-[108px] md:px-3.5 items-center justify-center gap-2 rounded-token-md border border-[var(--color-border-default)] bg-[var(--color-bg-subtle)] text-[14px] font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-bg-page)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)]"
      >
        <TriggerIcon className="h-[18px] w-[18px] md:h-4 md:w-4 shrink-0" aria-hidden="true" />
        <span className="hidden md:inline whitespace-nowrap">{triggerLabel}</span>
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Opções de tema"
          className="absolute right-0 top-full mt-2 w-48 rounded-token-md border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-2 shadow-xl z-50 flex flex-col gap-0.5"
        >
          {THEME_OPTIONS.map((option) => {
            const isSelected = preference === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="menuitemradio"
                aria-checked={isSelected}
                onClick={() => selectTheme(option.value)}
                className={`flex min-h-[44px] w-full items-center gap-2.5 rounded-token-sm px-3 text-left text-[14px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] ${
                  isSelected
                    ? "bg-[var(--color-brand-primary-soft)] text-[var(--color-brand-primary)] font-semibold"
                    : "text-[var(--color-text-primary)] hover:bg-[var(--color-bg-subtle)] font-normal"
                }`}
              >
                {renderOptionIcon(option.value, isSelected)}
                <span className="whitespace-nowrap">{option.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ThemeSelector;
