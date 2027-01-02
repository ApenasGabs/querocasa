export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "theme";

export interface ThemeOption {
  value: ThemePreference;
  label: string;
}

export const THEME_OPTIONS: readonly ThemeOption[] = [
  { value: "light", label: "Claro (Light)" },
  { value: "dark", label: "Escuro (Dark)" },
  { value: "system", label: "Sistema" },
];

/** Normalizes persisted or raw theme values to the supported 3-state preference. */
export function parseThemePreference(
  raw: string | null | undefined
): ThemePreference {
  if (raw === "light" || raw === "dark" || raw === "system") {
    return raw;
  }
  return "system";
}

/** Resolves a theme preference against the current OS color-scheme preference. */
export function resolveTheme(
  preference: ThemePreference,
  systemPrefersDark: boolean
): ResolvedTheme {
  if (preference === "dark") return "dark";
  if (preference === "light") return "light";
  return systemPrefersDark ? "dark" : "light";
}

export function getSystemPrefersDark(
  matchMediaFn:
    | ((query: string) => { matches: boolean })
    | undefined
    | null = typeof window !== "undefined" ? window.matchMedia?.bind(window) : null
): boolean {
  if (!matchMediaFn) return false;
  try {
    return Boolean(matchMediaFn("(prefers-color-scheme: dark)").matches);
  } catch {
    return false;
  }
}

export function getInitialTheme(
  storage: Pick<Storage, "getItem"> | null = typeof window !== "undefined"
    ? window.localStorage
    : null,
  matchMediaFn:
    | ((query: string) => { matches: boolean })
    | null = typeof window !== "undefined" ? window.matchMedia?.bind(window) : null
): { preference: ThemePreference; resolved: ResolvedTheme } {
  let saved: string | null = null;
  try {
    saved = storage?.getItem(THEME_STORAGE_KEY) ?? null;
  } catch {
    saved = null;
  }
  const preference = parseThemePreference(saved);
  const resolved = resolveTheme(preference, getSystemPrefersDark(matchMediaFn));
  return { preference, resolved };
}

export function applyThemePreference(
  preference: ThemePreference,
  options?: {
    doc?: Pick<Document, "documentElement"> | null;
    storage?: Pick<Storage, "setItem"> | null;
    matchMediaFn?: ((query: string) => { matches: boolean }) | null;
  }
): ResolvedTheme {
  const doc =
    options?.doc !== undefined
      ? options.doc
      : typeof document !== "undefined"
        ? document
        : null;
  const storage =
    options?.storage !== undefined
      ? options.storage
      : typeof window !== "undefined"
        ? window.localStorage
        : null;
  const matchMediaFn =
    options?.matchMediaFn !== undefined
      ? options.matchMediaFn
      : typeof window !== "undefined"
        ? window.matchMedia?.bind(window)
        : null;

  const resolved = resolveTheme(preference, getSystemPrefersDark(matchMediaFn));
  doc?.documentElement.setAttribute("data-theme", resolved);

  try {
    storage?.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // Ignore storage quota / privacy mode errors
  }

  return resolved;
}
