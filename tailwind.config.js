import daisyui from "daisyui";

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "Inter",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
      },
      colors: {
        brand: {
          primary: "var(--color-brand-primary)",
          "on-primary": "var(--color-brand-on-primary)",
          "primary-soft": "var(--color-brand-primary-soft)",
          accent: "var(--color-brand-accent)",
          "accent-soft": "var(--color-brand-accent-soft)",
        },
        surface: {
          page: "var(--color-bg-page)",
          DEFAULT: "var(--color-bg-surface)",
          subtle: "var(--color-bg-subtle)",
        },
        ink: {
          primary: "var(--color-text-primary)",
          secondary: "var(--color-text-secondary)",
        },
        line: {
          DEFAULT: "var(--color-border-default)",
          subtle: "var(--color-border-subtle)",
        },
        status: {
          success: "var(--color-status-success)",
          "success-soft": "var(--color-status-success-soft)",
          error: "var(--color-status-error)",
          "error-soft": "var(--color-status-error-soft)",
        },
        overlay: {
          scrim: "var(--color-overlay-scrim)",
          "badge-dark": "var(--color-overlay-badge-dark)",
          "on-badge-dark": "var(--color-overlay-on-badge-dark)",
        },
      },
      fontSize: {
        "heading-24": ["24px", { lineHeight: "1.25", fontWeight: "600" }],
        "title-20": ["20px", { lineHeight: "1.2", fontWeight: "600" }],
        "body-16": ["16px", { lineHeight: "1.4", fontWeight: "500" }],
        "caption-14": ["14px", { lineHeight: "1.4", fontWeight: "400" }],
        "label-12": ["12px", { lineHeight: "1.35", fontWeight: "500" }],
      },
      spacing: {
        "space-1": "4px",
        "space-2": "8px",
        "space-3": "12px",
        "space-4": "16px",
        "space-6": "24px",
        "space-8": "32px",
      },
      borderRadius: {
        "token-xs": "4px",
        "token-sm": "8px",
        "token-md": "12px",
        "token-lg": "16px",
        "token-xl": "24px",
      },
    },
  },
  plugins: [daisyui],
  daisyui: {
    themes: [
      {
        light: {
          primary: "#0F766E",
          "primary-content": "#FFFFFF",
          secondary: "#B45309",
          "secondary-content": "#FFFFFF",
          accent: "#B45309",
          "accent-content": "#FFFFFF",
          neutral: "#0F172A",
          "neutral-content": "#FFFFFF",
          "base-100": "#FFFFFF",
          "base-200": "#F8FAFC",
          "base-300": "#F1F5F9",
          "base-content": "#0F172A",
          success: "#065F46",
          "success-content": "#FFFFFF",
          warning: "#FEF3C7",
          "warning-content": "#B45309",
          error: "#B91C1C",
          "error-content": "#FFFFFF",
        },
        dark: {
          primary: "#2DD4BF",
          "primary-content": "#042F2E",
          secondary: "#FBBF24",
          "secondary-content": "#042F2E",
          accent: "#FBBF24",
          "accent-content": "#042F2E",
          neutral: "#1E293B",
          "neutral-content": "#F8FAFC",
          "base-100": "#111827",
          "base-200": "#0B1120",
          "base-300": "#1E293B",
          "base-content": "#F8FAFC",
          success: "#6EE7B7",
          "success-content": "#042F2E",
          warning: "#451A03",
          "warning-content": "#FBBF24",
          error: "#FCA5A5",
          "error-content": "#450A0A",
        },
      },
    ],
  },
};
