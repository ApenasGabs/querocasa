import { ReactNode } from "react";
import { ListingFilters } from "../../services/dataService";

export interface PropertyNavbarFiltersProps {
  filters: ListingFilters;
  onFilterChange: (next: ListingFilters) => void;
  onResetFilters: () => void;
  showMap?: boolean;
  onToggleMap?: () => void;
  navbarEndButton?: ReactNode;
}
