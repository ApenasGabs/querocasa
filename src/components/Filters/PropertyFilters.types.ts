import { ListingFilters } from "../../services/dataService";

export type Filters = ListingFilters;

export interface PropertyFiltersProps {
  filters: ListingFilters;
  onApply: (next: ListingFilters) => void;
  onReset: () => void;
}
