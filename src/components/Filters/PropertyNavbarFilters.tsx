import { List, Map as MapIcon, Search, SlidersHorizontal, X } from "lucide-react";
import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  fetchGeoLocations,
  ListingFilters,
  ListingSource,
  LocationOption,
  PropertyType,
  SortOption,
} from "../../services/dataService";
import CompactSelect, { CompactSelectOption } from "./CompactSelect";
import FilterSheetModal from "./FilterSheetModal";
import {
  countActiveFilters,
  countMoreFilters,
  countTabletExtraFilters,
  filterLocationsByQuery,
  getActiveFilterChips,
  parseOptionalPositiveInt,
  PROPERTY_TYPE_SHORT_LABELS,
  removeFilterChip,
  SORT_LABELS,
  SOURCE_LABELS,
} from "./filterHelpers";
import { PropertyNavbarFiltersProps } from "./PropertyNavbarFilters.types";

const PROPERTY_TYPE_OPTIONS: readonly CompactSelectOption[] = [
  { value: "", label: "Todos os tipos" },
  { value: "house", label: "Casa" },
  { value: "apartment", label: "Apartamento" },
  { value: "kitnet", label: "Kitnet / Studio" },
  { value: "other", label: "Outros" },
];

const ROOMS_OPTIONS: readonly CompactSelectOption[] = [
  { value: "", label: "Todos os quartos" },
  { value: "1", label: "1+ quarto" },
  { value: "2", label: "2+ quartos" },
  { value: "3", label: "3+ quartos" },
  { value: "4", label: "4+ quartos" },
];

const PARKING_OPTIONS: readonly CompactSelectOption[] = [
  { value: "", label: "Qualquer garagem" },
  { value: "1", label: "1+ vaga" },
  { value: "2", label: "2+ vagas" },
  { value: "3", label: "3+ vagas" },
  { value: "4", label: "4+ vagas" },
];

const DISTANCE_OPTIONS: readonly CompactSelectOption[] = [
  { value: "", label: "Qualquer distância" },
  { value: "5", label: "Até 5 km" },
  { value: "10", label: "Até 10 km" },
  { value: "15", label: "Até 15 km" },
  { value: "20", label: "Até 20 km" },
  { value: "30", label: "Até 30 km" },
];

const SOURCE_OPTIONS: readonly CompactSelectOption[] = [
  { value: "", label: "Todos portais" },
  { value: "olx", label: "OLX" },
  { value: "zap", label: "ZAP" },
  { value: "vivareal", label: "VivaReal" },
  { value: "chavesnamao", label: "Chaves na Mão" },
];

const SORT_OPTIONS: readonly CompactSelectOption[] = [
  { value: "recent", label: "Mais recentes" },
  { value: "price_asc", label: "Menor preço" },
  { value: "price_desc", label: "Maior preço" },
  { value: "price_m2_asc", label: "Menor R$/m²" },
  { value: "distance_asc", label: "Mais perto do centro" },
];

const INPUT_CLASS =
  "h-[44px] min-h-[44px] rounded-token-sm border border-[var(--color-border-default)] bg-[var(--color-bg-subtle)] text-[14px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-primary)] [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none";

interface SearchAutocompleteInputProps {
  value: string;
  locations: LocationOption[];
  placeholder?: string;
  className?: string;
  inputClassName?: string;
  iconClassName?: string;
  onChange: (value: string) => void;
  onSubmit: (overrideQuery?: string) => void;
}

const SearchAutocompleteInput: React.FC<SearchAutocompleteInputProps> = ({
  value,
  locations,
  placeholder = "Bairro ou endereço...",
  className = "",
  inputClassName = "",
  iconClassName = "",
  onChange,
  onSubmit,
}) => {
  const [focused, setFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();

  const suggestions = useMemo(() => {
    const trimmed = value.trim();
    if (trimmed.length < 2) return [];
    const matches = filterLocationsByQuery(locations, trimmed);
    if (
      matches.length === 1 &&
      matches[0].label.toLowerCase() === trimmed.toLowerCase()
    ) {
      return [];
    }
    return matches.slice(0, 8);
  }, [locations, value]);

  const showDropdown = focused && suggestions.length > 0;

  useEffect(() => {
    setActiveIndex(-1);
  }, [value]);

  useEffect(() => {
    if (!focused) return;
    const handleOutside = (event: MouseEvent) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target as Node)
      ) {
        setFocused(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [focused]);

  const selectSuggestion = (option: LocationOption) => {
    onChange(option.value);
    setFocused(false);
    setActiveIndex(-1);
    onSubmit(option.value);
  };

  return (
    <div
      ref={wrapperRef}
      className={`relative ${className}`}
      onBlur={(e) => {
        if (
          wrapperRef.current &&
          !wrapperRef.current.contains(e.relatedTarget as Node | null)
        ) {
          setFocused(false);
          setActiveIndex(-1);
        }
      }}
    >
      <Search
        className={`pointer-events-none absolute top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-secondary)] ${iconClassName || "left-3"}`}
        aria-hidden="true"
      />
      <input
        type="text"
        autoComplete="off"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={showDropdown}
        aria-controls={showDropdown ? listboxId : undefined}
        aria-activedescendant={
          showDropdown && activeIndex >= 0
            ? `${listboxId}-opt-${activeIndex}`
            : undefined
        }
        aria-label="Buscar por bairro ou endereço"
        data-neighborhoods-count={locations.length}
        placeholder={placeholder}
        value={value}
        onFocus={() => setFocused(true)}
        onChange={(e) => {
          onChange(e.target.value);
          setFocused(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            setFocused(false);
            setActiveIndex(-1);
            return;
          }
          if (e.key === "ArrowDown" && showDropdown) {
            e.preventDefault();
            setActiveIndex((prev) =>
              prev < suggestions.length - 1 ? prev + 1 : 0
            );
            return;
          }
          if (e.key === "ArrowUp" && showDropdown) {
            e.preventDefault();
            setActiveIndex((prev) =>
              prev > 0 ? prev - 1 : suggestions.length - 1
            );
            return;
          }
          if (e.key === "Enter") {
            if (showDropdown && activeIndex >= 0 && suggestions[activeIndex]) {
              e.preventDefault();
              selectSuggestion(suggestions[activeIndex]);
            } else {
              setFocused(false);
              onSubmit();
            }
          }
        }}
        className={`${INPUT_CLASS} w-full ${inputClassName || "pl-9 pr-3"}`}
      />

      {showDropdown && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label="Sugestões de bairros"
          className="absolute left-0 right-0 top-full z-40 mt-1 max-h-64 overflow-y-auto rounded-token-md border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-1 shadow-xl"
        >
          {suggestions.map((loc, idx) => {
            const isHighlighted = idx === activeIndex;
            return (
              <li
                key={loc.label}
                id={`${listboxId}-opt-${idx}`}
                role="option"
                aria-selected={isHighlighted}
              >
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    selectSuggestion(loc);
                  }}
                  className={`flex min-h-[44px] w-full items-center rounded-token-sm px-3 text-left text-[14px] transition-colors ${
                    isHighlighted
                      ? "bg-[var(--color-brand-primary-soft)] text-[var(--color-brand-primary)] font-medium"
                      : "text-[var(--color-text-primary)] hover:bg-[var(--color-bg-subtle)]"
                  }`}
                >
                  {loc.label}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

const PropertyNavbarFilters: React.FC<PropertyNavbarFiltersProps> = ({
  filters,
  onFilterChange,
  onResetFilters,
  showMap = false,
  onToggleMap,
  navbarEndButton,
}) => {
  const [draft, setDraft] = useState<ListingFilters>(filters);
  const [locations, setLocations] = useState<LocationOption[]>([]);
  const [moreOpen, setMoreOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);

  const moreContainerRef = useRef<HTMLDivElement>(null);
  const moreTriggerRef = useRef<HTMLButtonElement>(null);
  const draftRef = useRef<ListingFilters>(draft);
  const filtersRef = useRef<ListingFilters>(filters);

  draftRef.current = draft;
  filtersRef.current = filters;

  useEffect(() => {
    setDraft(filters);
  }, [filters]);

  useEffect(() => {
    fetchGeoLocations()
      .then(setLocations)
      .catch((err) => {
        console.warn("Autocomplete de bairros indisponível:", err);
      });
  }, []);

  const applyDraft = (patch?: Partial<ListingFilters>) => {
    const next: ListingFilters = {
      ...draftRef.current,
      ...patch,
      page: 1,
    };
    setDraft(next);
    onFilterChange(next);
  };

  useEffect(() => {
    if (!moreOpen) return;

    const commitPendingAreaAndClose = (restoreFocus = false) => {
      if (draftRef.current.minArea !== filtersRef.current.minArea) {
        onFilterChange({
          ...draftRef.current,
          page: 1,
        });
      }
      setMoreOpen(false);
      if (restoreFocus) {
        moreTriggerRef.current?.focus();
      }
    };

    const handleOutside = (event: MouseEvent) => {
      if (
        moreContainerRef.current &&
        !moreContainerRef.current.contains(event.target as Node)
      ) {
        commitPendingAreaAndClose(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        commitPendingAreaAndClose(true);
      }
    };

    const handleFocusIn = (event: FocusEvent) => {
      if (
        moreContainerRef.current &&
        !moreContainerRef.current.contains(event.target as Node)
      ) {
        commitPendingAreaAndClose(false);
      }
    };

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("focusin", handleFocusIn);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("focusin", handleFocusIn);
    };
  }, [moreOpen, onFilterChange]);

  const moreCount = countMoreFilters(filters);
  const tabletExtraCount = countTabletExtraFilters(filters);
  const activeChips = useMemo(() => getActiveFilterChips(filters), [filters]);
  const activeCount = countActiveFilters(filters);

  const propertyTypeDisplay = filters.propertyType
    ? PROPERTY_TYPE_SHORT_LABELS[filters.propertyType]
    : "Tipo";
  const roomsDisplay = filters.rooms ? `${filters.rooms}+ quartos` : "Quartos";
  const parkingDisplay = filters.parking
    ? `${filters.parking}+ ${filters.parking === 1 ? "vaga" : "vagas"}`
    : "Garagem";
  const distanceDisplay = filters.maxDistanceKm
    ? `Até ${filters.maxDistanceKm} km`
    : "Distância";
  const sourceDisplay = filters.source
    ? SOURCE_LABELS[filters.source]
    : "Portal";
  const sortDisplay =
    filters.sort !== "recent" ? SORT_LABELS[filters.sort] : "Ordenar";

  const renderMapToggleButton = (variant: "desktop" | "tablet" | "mobile") => {
    if (!onToggleMap && navbarEndButton) {
      return navbarEndButton;
    }
    const Icon = showMap ? List : MapIcon;
    const baseClasses = showMap
      ? "bg-[var(--color-brand-primary)] text-[var(--color-brand-on-primary)] border-transparent font-semibold"
      : variant === "mobile"
        ? "bg-[var(--color-brand-primary-soft)] text-[var(--color-brand-primary)] border-transparent"
        : "bg-[var(--color-bg-subtle)] text-[var(--color-text-primary)] border-[var(--color-border-default)] hover:bg-[var(--color-bg-page)] font-medium";

    if (variant === "mobile") {
      return (
        <button
          type="button"
          onClick={onToggleMap}
          aria-pressed={showMap}
          aria-label={showMap ? "Ocultar mapa" : "Mapa"}
          className={`inline-flex h-[44px] w-[44px] min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-token-sm border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] ${baseClasses}`}
        >
          <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
        </button>
      );
    }

    const label =
      variant === "tablet"
        ? showMap
          ? "Ocultar"
          : "Mapa"
        : showMap
          ? "Ocultar mapa"
          : "Mapa";

    return (
      <button
        type="button"
        onClick={onToggleMap}
        aria-pressed={showMap}
        className={`inline-flex h-[44px] min-h-[44px] shrink-0 items-center justify-center gap-2 xl:gap-1 min-[1400px]:gap-2 rounded-token-sm border px-3 xl:px-2 min-[1400px]:px-3 text-[14px] xl:text-[12px] min-[1400px]:text-[14px] whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] ${baseClasses}`}
      >
        <Icon className="h-4 w-4 xl:h-3.5 xl:w-3.5 min-[1400px]:h-4 min-[1400px]:w-4 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </button>
    );
  };

  const renderPrimaryActions = (compactDesktop = false) => (
    <>
      <button
        type="button"
        onClick={() => applyDraft()}
        className={`inline-flex h-[44px] min-h-[44px] shrink-0 items-center justify-center rounded-token-sm bg-[var(--color-brand-primary)] font-semibold text-[var(--color-brand-on-primary)] whitespace-nowrap hover:opacity-95 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] ${
          compactDesktop
            ? "px-2 min-[1400px]:px-3.5 text-[12px] min-[1400px]:text-[14px]"
            : "px-3.5 text-[14px]"
        }`}
      >
        Filtrar
      </button>
      <button
        type="button"
        onClick={onResetFilters}
        className={`inline-flex h-[44px] min-h-[44px] shrink-0 items-center justify-center rounded-token-sm border border-[var(--color-border-default)] bg-[var(--color-bg-subtle)] font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-page)] whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] ${
          compactDesktop
            ? "px-1.5 min-[1400px]:px-3 text-[12px] min-[1400px]:text-[14px]"
            : "px-3 text-[14px]"
        }`}
      >
        Limpar
      </button>
    </>
  );

  const renderPriceInputs = (widthClass: string, extraClass = "") => (
    <>
      <input
        type="number"
        min={0}
        aria-label="Preço mínimo"
        placeholder="R$ mín"
        value={draft.minPrice ?? ""}
        onChange={(e) =>
          setDraft((prev) => ({
            ...prev,
            minPrice: parseOptionalPositiveInt(e.target.value),
          }))
        }
        onKeyDown={(e) => {
          if (e.key === "Enter") applyDraft();
        }}
        className={`${INPUT_CLASS} ${widthClass} ${extraClass || "px-2"} shrink-0`}
      />
      <input
        type="number"
        min={0}
        aria-label="Preço máximo"
        placeholder="R$ máx"
        value={draft.maxPrice ?? ""}
        onChange={(e) =>
          setDraft((prev) => ({
            ...prev,
            maxPrice: parseOptionalPositiveInt(e.target.value),
          }))
        }
        onKeyDown={(e) => {
          if (e.key === "Enter") applyDraft();
        }}
        className={`${INPUT_CLASS} ${widthClass} ${extraClass || "px-2"} shrink-0`}
      />
    </>
  );

  return (
    <section
      aria-label="Busca e filtros de imóveis"
      className="bg-[var(--color-bg-surface)] border-b border-[var(--color-border-subtle)] px-3.5 md:px-6 xl:px-2.5 min-[1400px]:px-6 py-2.5"
    >
      {/* Desktop (>= 1280px): Single-row filter bar + Mais filtros popover */}
      <div className="hidden xl:flex items-center gap-1 min-[1400px]:gap-1.5 2xl:gap-2">
        <SearchAutocompleteInput
          value={draft.q}
          locations={locations}
          placeholder="Bairro ou endereço..."
          className="flex-1 min-w-[125px] max-w-[240px]"
          iconClassName="left-3 xl:left-2 min-[1400px]:left-3"
          inputClassName="xl:pl-7 xl:pr-1.5 min-[1400px]:pl-9 min-[1400px]:pr-3 xl:text-[12px] min-[1400px]:text-[14px]"
          onChange={(q) => setDraft((prev) => ({ ...prev, q }))}
          onSubmit={(overrideQuery) =>
            applyDraft(
              overrideQuery !== undefined ? { q: overrideQuery } : undefined
            )
          }
        />

        {renderPriceInputs(
          "w-[78px] min-[1400px]:w-[92px]",
          "xl:px-1.5 min-[1400px]:px-2 xl:text-[12px] min-[1400px]:text-[14px]"
        )}

        <CompactSelect
          ariaLabel="Tipo de imóvel"
          value={draft.propertyType ?? ""}
          displayLabel={propertyTypeDisplay}
          isActive={Boolean(draft.propertyType)}
          options={PROPERTY_TYPE_OPTIONS}
          onChange={(val) =>
            applyDraft({ propertyType: val as PropertyType | "" })
          }
          className="shrink-0"
        />

        <CompactSelect
          ariaLabel="Mínimo de quartos"
          value={draft.rooms ? String(draft.rooms) : ""}
          displayLabel={roomsDisplay}
          isActive={Boolean(draft.rooms)}
          options={ROOMS_OPTIONS}
          onChange={(val) => applyDraft({ rooms: parseOptionalPositiveInt(val) })}
          className="shrink-0"
        />

        <CompactSelect
          ariaLabel="Mínimo de vagas de garagem"
          value={draft.parking ? String(draft.parking) : ""}
          displayLabel={parkingDisplay}
          isActive={Boolean(draft.parking)}
          options={PARKING_OPTIONS}
          onChange={(val) =>
            applyDraft({ parking: parseOptionalPositiveInt(val) })
          }
          className="shrink-0"
        />

        <CompactSelect
          ariaLabel="Distância máxima do centro"
          value={draft.maxDistanceKm ? String(draft.maxDistanceKm) : ""}
          displayLabel={distanceDisplay}
          isActive={Boolean(draft.maxDistanceKm)}
          options={DISTANCE_OPTIONS}
          onChange={(val) =>
            applyDraft({ maxDistanceKm: parseOptionalPositiveInt(val) })
          }
          className="shrink-0"
        />

        <CompactSelect
          ariaLabel="Fonte"
          value={draft.source ?? ""}
          displayLabel={sourceDisplay}
          isActive={Boolean(draft.source)}
          options={SOURCE_OPTIONS}
          onChange={(val) =>
            applyDraft({ source: val as ListingSource | "" })
          }
          className="shrink-0"
        />

        <CompactSelect
          ariaLabel="Ordenar por"
          value={draft.sort}
          displayLabel={sortDisplay}
          isActive={draft.sort !== "recent"}
          options={SORT_OPTIONS}
          onChange={(val) => applyDraft({ sort: val as SortOption })}
          className="shrink-0"
        />

        <div ref={moreContainerRef} className="relative shrink-0">
          <button
            ref={moreTriggerRef}
            type="button"
            aria-expanded={moreOpen}
            aria-haspopup="dialog"
            data-testid="more-filters-button"
            onClick={() => setMoreOpen((prev) => !prev)}
            className={`inline-flex h-[44px] min-h-[44px] items-center justify-center gap-1.5 xl:gap-1 min-[1400px]:gap-1.5 rounded-token-sm border px-1.5 min-[1400px]:px-3 text-[12px] min-[1400px]:text-[14px] whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] ${
              moreCount > 0 || moreOpen
                ? "border-[var(--color-brand-primary)] bg-[var(--color-brand-primary-soft)] text-[var(--color-brand-primary)] font-semibold"
                : "border-[var(--color-border-default)] bg-[var(--color-bg-subtle)] text-[var(--color-text-primary)] hover:bg-[var(--color-bg-page)] font-medium"
            }`}
          >
            <SlidersHorizontal className="h-4 w-4 xl:h-3.5 xl:w-3.5 min-[1400px]:h-4 min-[1400px]:w-4 shrink-0" aria-hidden="true" />
            <span>{moreCount > 0 ? `Mais (${moreCount})` : "Mais"}</span>
          </button>

          {moreOpen && (
            <div
              role="dialog"
              aria-label="Mais filtros"
              data-testid="more-filters-popover"
              className="absolute right-0 top-full z-40 mt-2 w-[276px] rounded-token-md border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-4 shadow-xl"
            >
              <h3 className="mb-3 text-[16px] font-semibold text-[var(--color-text-primary)]">
                Mais filtros
              </h3>

              <div className="mb-3">
                <label
                  htmlFor="desktop-min-area"
                  className="mb-1.5 block text-[12px] font-medium text-[var(--color-text-secondary)]"
                >
                  Área mínima (m²)
                </label>
                <input
                  id="desktop-min-area"
                  type="number"
                  min={0}
                  placeholder="Ex: 70 m²"
                  value={draft.minArea ?? ""}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      minArea: parseOptionalPositiveInt(e.target.value),
                    }))
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      applyDraft();
                      setMoreOpen(false);
                    }
                  }}
                  className={`${INPUT_CLASS} w-full px-3`}
                />
              </div>

              <div>
                <span className="mb-1.5 block text-[12px] font-medium text-[var(--color-text-secondary)]">
                  Banheiros
                </span>
                <div className="grid grid-cols-4 gap-2">
                  {[1, 2, 3, 4].map((n) => {
                    const isSelected = draft.bathrooms === n;
                    return (
                      <button
                        key={n}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => {
                          const nextBathrooms = isSelected ? null : n;
                          applyDraft({ bathrooms: nextBathrooms });
                        }}
                        className={`inline-flex h-[44px] min-h-[44px] items-center justify-center rounded-token-sm border text-[14px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] ${
                          isSelected
                            ? "border-[var(--color-brand-primary)] bg-[var(--color-brand-primary)] text-[var(--color-brand-on-primary)] font-semibold"
                            : "border-[var(--color-border-default)] bg-[var(--color-bg-subtle)] text-[var(--color-text-primary)] hover:bg-[var(--color-bg-page)]"
                        }`}
                      >
                        {n}+
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {renderPrimaryActions(true)}

        <div className="ml-auto shrink-0">{renderMapToggleButton("desktop")}</div>
      </div>

      {/* Tablet (768px - 1279px): 2-row filter bar with >=44px touch targets */}
      <div className="hidden md:flex xl:hidden flex-col gap-2">
        <div className="flex items-center gap-2">
          <SearchAutocompleteInput
            value={draft.q}
            locations={locations}
            placeholder="Bairro ou endereço..."
            className="flex-1 min-w-0"
            onChange={(q) => setDraft((prev) => ({ ...prev, q }))}
            onSubmit={(overrideQuery) =>
              applyDraft(
                overrideQuery !== undefined ? { q: overrideQuery } : undefined
              )
            }
          />

          {renderPriceInputs("w-[100px]")}

          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            aria-expanded={sheetOpen}
            className={`inline-flex h-[44px] min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-token-sm border px-3.5 text-[14px] whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] ${
              tabletExtraCount > 0
                ? "border-[var(--color-brand-primary)] bg-[var(--color-brand-primary-soft)] text-[var(--color-brand-primary)] font-semibold"
                : "border-[var(--color-border-default)] bg-[var(--color-bg-subtle)] text-[var(--color-text-primary)] hover:bg-[var(--color-bg-page)] font-medium"
            }`}
          >
            <SlidersHorizontal className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {tabletExtraCount > 0
                ? `Filtros (${tabletExtraCount})`
                : "Filtros"}
            </span>
          </button>

          {renderMapToggleButton("tablet")}
        </div>

        <div className="flex items-center gap-2">
          <CompactSelect
            ariaLabel="Tipo de imóvel"
            value={draft.propertyType ?? ""}
            displayLabel={propertyTypeDisplay}
            isActive={Boolean(draft.propertyType)}
            options={PROPERTY_TYPE_OPTIONS}
            onChange={(val) =>
              applyDraft({ propertyType: val as PropertyType | "" })
            }
            className="flex-1 min-w-0"
          />

          <CompactSelect
            ariaLabel="Mínimo de quartos"
            value={draft.rooms ? String(draft.rooms) : ""}
            displayLabel={roomsDisplay}
            isActive={Boolean(draft.rooms)}
            options={ROOMS_OPTIONS}
            onChange={(val) =>
              applyDraft({ rooms: parseOptionalPositiveInt(val) })
            }
            className="flex-1 min-w-0"
          />

          <CompactSelect
            ariaLabel="Fonte"
            value={draft.source ?? ""}
            displayLabel={sourceDisplay}
            isActive={Boolean(draft.source)}
            options={SOURCE_OPTIONS}
            onChange={(val) =>
              applyDraft({ source: val as ListingSource | "" })
            }
            className="flex-1 min-w-0"
          />

          <CompactSelect
            ariaLabel="Ordenar por"
            value={draft.sort}
            displayLabel={sortDisplay}
            isActive={draft.sort !== "recent"}
            options={SORT_OPTIONS}
            onChange={(val) => applyDraft({ sort: val as SortOption })}
            className="flex-1 min-w-0"
          />

          {renderPrimaryActions()}
        </div>
      </div>

      {/* Mobile (< 768px): Compact search + 44x44 triggers + removable chips */}
      <div className="flex md:hidden flex-col gap-2">
        <div className="flex items-center gap-2">
          <SearchAutocompleteInput
            value={draft.q}
            locations={locations}
            placeholder="Bairro ou endereço"
            className="flex-1 min-w-0"
            onChange={(q) => setDraft((prev) => ({ ...prev, q }))}
            onSubmit={(overrideQuery) =>
              applyDraft(
                overrideQuery !== undefined ? { q: overrideQuery } : undefined
              )
            }
          />

          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            aria-expanded={sheetOpen}
            aria-label={
              activeCount > 0
                ? `Filtros (${activeCount} ativos)`
                : "Abrir filtros"
            }
            data-testid="mobile-filters-button"
            className={`relative inline-flex h-[44px] w-[44px] min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-token-sm border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] ${
              activeCount > 0
                ? "border-[var(--color-brand-primary)] bg-[var(--color-brand-primary-soft)] text-[var(--color-brand-primary)]"
                : "border-[var(--color-border-default)] bg-[var(--color-bg-subtle)] text-[var(--color-text-primary)]"
            }`}
          >
            <SlidersHorizontal className="h-[18px] w-[18px]" aria-hidden="true" />
            {activeCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 inline-flex h-[20px] min-w-[20px] items-center justify-center rounded-full bg-[var(--color-brand-primary)] px-1 text-[12px] font-semibold leading-none text-[var(--color-brand-on-primary)]">
                {activeCount}
              </span>
            )}
          </button>

          {renderMapToggleButton("mobile")}
        </div>

        {activeChips.length > 0 && (
          <div
            className="flex flex-wrap items-center gap-2"
            aria-label="Filtros ativos"
            data-testid="active-filter-chips"
          >
            {activeChips.map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => onFilterChange(removeFilterChip(filters, chip))}
                aria-label={`Remover filtro ${chip.label}`}
                className="inline-flex h-[44px] min-h-[44px] items-center gap-1.5 rounded-token-xl bg-[var(--color-brand-primary-soft)] px-3.5 text-[14px] font-medium text-[var(--color-brand-primary)] hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)]"
              >
                <span className="whitespace-nowrap">{chip.label}</span>
                <X className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
      </div>

      <FilterSheetModal
        open={sheetOpen}
        initialDraft={draft}
        onClose={() => setSheetOpen(false)}
        onApply={(next) => {
          setDraft(next);
          onFilterChange(next);
        }}
        onReset={onResetFilters}
      />
    </section>
  );
};

export default PropertyNavbarFilters;
