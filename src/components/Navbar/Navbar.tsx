import { Home } from "lucide-react";
import type { ReactNode } from "react";

interface NavbarProps {
  links?: ReactNode[];
  removeHomeButton?: boolean;
  navbarEndButton?: ReactNode;
}

const Navbar = ({
  links = [],
  removeHomeButton,
  navbarEndButton,
}: NavbarProps) => {
  return (
    <div className="navbar bg-base-100 border-b border-base-200 px-3 lg:px-6 flex-wrap gap-2">
      <div className="flex items-center gap-2 shrink-0">
        {!removeHomeButton && (
          <a
            href="/"
            className="text-xl font-bold whitespace-nowrap inline-flex items-center gap-1.5"
          >
            <span>Quero</span>
            <Home className="h-5 w-5 text-primary" aria-hidden="true" />
          </a>
        )}
      </div>

      <div className="flex-1 flex flex-wrap items-center gap-2 justify-start lg:justify-center">
        {links.map((navbarLink, index) => (
          <div key={index} className="flex items-center">
            {navbarLink}
          </div>
        ))}
      </div>

      <div className="flex items-center shrink-0">{navbarEndButton}</div>
    </div>
  );
};

export default Navbar;
