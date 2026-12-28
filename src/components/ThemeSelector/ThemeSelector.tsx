import { useEffect, useRef, useState } from "react";

const THEME_LIST = [
  "light",
  "dark",
  "cupcake",
  "bumblebee",
  "emerald",
  "corporate",
  "synthwave",
  "retro",
  "cyberpunk",
  "valentine",
  "halloween",
  "garden",
  "forest",
  "aqua",
  "lofi",
  "pastel",
  "fantasy",
  "wireframe",
  "black",
  "luxury",
  "dracula",
  "cmyk",
  "autumn",
  "business",
  "acid",
  "lemonade",
  "night",
  "coffee",
  "winter",
  "dim",
  "nord",
  "sunset",
];

const ThemeSelector = () => {
  const [open, setOpen] = useState(false);
  const [currentTheme, setCurrentTheme] = useState("light");
  const containerRef = useRef<HTMLDivElement>(null);

  const applyTheme = (theme: string) => {
    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.className = theme;
    localStorage.setItem("theme", theme);
    setCurrentTheme(theme);
    setOpen(false);
  };

  useEffect(() => {
    const saved = localStorage.getItem("theme");
    if (saved && THEME_LIST.includes(saved)) {
      document.documentElement.setAttribute("data-theme", saved);
      document.documentElement.className = saved;
      setCurrentTheme(saved);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const onClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        className="btn btn-sm btn-ghost"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
      >
        Temas
      </button>
      {open && (
        <ul
          role="menu"
          className="menu bg-base-200 text-base-content rounded-box shadow-xl absolute right-0 top-full mt-2 w-48 max-h-80 overflow-y-auto flex-nowrap z-50 p-2"
        >
          {THEME_LIST.map((theme) => (
            <li key={theme}>
              <button
                type="button"
                className={`btn btn-sm btn-ghost justify-start ${
                  currentTheme === theme ? "btn-active" : ""
                }`}
                onClick={() => applyTheme(theme)}
              >
                {theme.charAt(0).toUpperCase() + theme.slice(1)}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default ThemeSelector;
