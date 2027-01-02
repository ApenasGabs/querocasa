import type { ReactNode } from "react";
import QueroCasaLogo from "./QueroCasaLogo";

interface NavbarProps {
  links?: ReactNode[];
  removeHomeButton?: boolean;
  navbarEndButton?: ReactNode;
  tabsSlot?: ReactNode;
  countText?: string;
  freshnessFull?: string | null;
  freshnessCompact?: string | null;
  hideMobileMeta?: boolean;
}

const Navbar = ({
  links = [],
  removeHomeButton,
  navbarEndButton,
  tabsSlot,
  countText,
  freshnessFull,
  freshnessCompact,
  hideMobileMeta = false,
}: NavbarProps) => {
  if (removeHomeButton) {
    return (
      <div className="bg-[var(--color-bg-surface)] border-b border-[var(--color-border-subtle)] px-3.5 md:px-6 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex-1 flex flex-wrap items-center gap-2 justify-start lg:justify-center">
          {links.map((navbarLink, index) => (
            <div key={index} className="flex items-center">
              {navbarLink}
            </div>
          ))}
        </div>
        {navbarEndButton && (
          <div className="flex items-center shrink-0">{navbarEndButton}</div>
        )}
      </div>
    );
  }

  return (
    <header className="relative z-30 bg-[var(--color-bg-surface)] border-b border-[var(--color-border-subtle)] text-[var(--color-text-primary)]">
      <div className="mx-auto w-full px-3.5 md:px-6 py-2 lg:py-0 lg:min-h-[64px] flex flex-wrap lg:flex-nowrap items-center justify-between gap-x-3 gap-y-2">
        <div className="order-1 flex items-center shrink-0 lg:mr-auto">
          <a
            href="/"
            aria-label="QueroCasa — Página inicial"
            className="inline-flex min-h-[44px] min-w-[44px] items-center rounded-token-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)]"
          >
            <QueroCasaLogo />
          </a>
        </div>

        {tabsSlot && (
          <div className="order-4 md:order-2 lg:order-2 w-full md:w-auto flex items-center justify-center shrink-0">
            {tabsSlot}
          </div>
        )}

        <div className="order-3 md:order-3 lg:order-5 flex items-center shrink-0 lg:ml-auto">
          {navbarEndButton}
        </div>

        <div
          className="hidden md:block lg:hidden basis-full h-0 order-3"
          aria-hidden="true"
        />

        {countText && (
          <span
            data-testid="listing-count"
            className={`${
              hideMobileMeta ? "hidden md:inline" : ""
            } order-5 md:order-4 lg:order-3 w-full md:w-auto text-[14px] font-medium text-[var(--color-text-secondary)] whitespace-nowrap`}
          >
            {countText}
          </span>
        )}

        {freshnessFull && (
          <span
            data-testid="freshness-badge"
            className={`${
              hideMobileMeta ? "hidden md:inline-flex" : "inline-flex"
            } order-2 md:order-5 lg:order-4 ml-auto md:ml-0 h-[30px] items-center gap-1.5 rounded-full bg-[var(--color-status-success-soft)] px-2.5 lg:px-3 text-[12px] font-semibold text-[var(--color-status-success)] whitespace-nowrap shrink-0`}
          >
            <span
              className="h-2 w-2 rounded-full bg-[var(--color-status-success)] shrink-0"
              aria-hidden="true"
            />
            <span className="lg:hidden">{freshnessCompact ?? freshnessFull}</span>
            <span className="hidden lg:inline">{freshnessFull}</span>
          </span>
        )}
      </div>
    </header>
  );
};

export default Navbar;
