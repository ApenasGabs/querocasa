import React from "react";

interface QueroCasaLogoProps {
  className?: string;
}

const QueroCasaLogo: React.FC<QueroCasaLogoProps> = ({ className = "" }) => {
  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap ${className}`}>
      <span
        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-token-sm border border-[var(--color-border-default)] bg-[var(--color-brand-primary-soft)]"
        aria-hidden="true"
      >
        <svg
          width="28"
          height="28"
          viewBox="0 0 28 28"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-7 w-7"
        >
          <path
            d="M4.667 14L14 5.833 23.333 14M7 12.833v9.334h14v-9.334"
            stroke="var(--color-brand-primary)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M11.667 22.167v-5.834h4.666v5.834"
            stroke="var(--color-brand-accent)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className="text-[20px] font-semibold leading-[1.2] tracking-[-0.01em] text-[var(--color-text-primary)] whitespace-nowrap">
        QueroCasa
      </span>
    </span>
  );
};

export default QueroCasaLogo;
