import { ChevronDown, X } from "lucide-react";
import React, { useEffect, useRef, useState } from "react";
import {
  ListingFilters,
  ListingSource,
  PropertyType,
  SortOption,
} from "../../services/dataService";
import { parseOptionalPositiveInt } from "./filterHelpers";

interface FilterSheetModalProps {
  open: boolean;
  initialDraft: ListingFilters;
  onClose: () => void;
  onApply: (next: ListingFilters) => void;
  onReset: () => void;
}

const SHEET_FIELD_CLASS =
  "h-[44px] min-h-[44px] w-full rounded-token-sm border border-[var(--color-border-default)] bg-[var(--color-bg-subtle)] px-3 text-[14px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-primary)]";

const SHEET_SELECT_CLASS =
  "h-[44px] min-h-[44px] w-full appearance-none rounded-token-sm border border-[var(--color-border-default)] bg-[var(--color-bg-subtle)] pl-3 pr-9 text-[14px] text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-primary)]";

const SHEET_LABEL_CLASS =
  "mb-1.5 block text-[12px] font-medium text-[var(--color-text-secondary)]";

/** Full F02 filter modal / mobile bottom sheet with sticky footer actions. */
const FilterSheetModal: React.FC<FilterSheetModalProps> = ({
  open,
  initialDraft,
  onClose,
  onApply,
  onReset,
}) => {
  const [sheetDraft, setSheetDraft] = useState<ListingFilters>(initialDraft);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) {
      setSheetDraft(initialDraft);
    }
  }, [open, initialDraft]);

  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const renderSelect = (
    id: string,
    label: string,
    value: string,
    onChange: (val: string) => void,
    options: Array<{ value: string; label: string }>
  ) => (
    <div>
      <label htmlFor={id} className={SHEET_LABEL_CLASS}>
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={SHEET_SELECT_CLASS}
        >
          {options.map((opt) => (
            <option
              key={opt.value}
              value={opt.value}
              className="bg-[var(--color-bg-surface)] text-[var(--color-text-primary)]"
            >
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-secondary)]"
          aria-hidden="true"
        />
      </div>
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center md:justify-center bg-[var(--color-overlay-scrim)]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="filters-sheet-title"
      data-testid="filters-sheet-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className="relative flex max-h-[90dvh] w-full md:max-w-lg flex-col overflow-hidden rounded-t-token-lg md:rounded-token-lg bg-[var(--color-bg-surface)] text-[var(--color-text-primary)] shadow-2xl border border-[var(--color-border-subtle)]"
        data-testid="filters-sheet-panel"
      >
        <div
          className="mx-auto mt-2.5 h-1 w-9 shrink-0 rounded-token-xs bg-[var(--color-border-default)] md:hidden"
          aria-hidden="true"
        />

        <div className="flex shrink-0 items-center justify-between px-4 pt-3 pb-3">
          <h2
            id="filters-sheet-title"
            className="text-[20px] font-semibold leading-tight text-[var(--color-text-primary)]"
          >
            Filtros avançados
          </h2>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Fechar filtros"
            className="inline-flex h-[44px] w-[44px] min-h-[44px] min-w-[44px] items-center justify-center rounded-token-sm bg-[var(--color-bg-subtle)] text-[var(--color-text-primary)] hover:bg-[var(--color-bg-page)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 pb-5">
          <div className="grid grid-cols-2 gap-3">
            {renderSelect(
              "sheet-property-type",
              "Tipo de imóvel",
              sheetDraft.propertyType ?? "",
              (val) =>
                setSheetDraft((prev) => ({
                  ...prev,
                  propertyType: val as PropertyType | "",
                })),
              [
                { value: "", label: "Todos os tipos" },
                { value: "house", label: "Casa" },
                { value: "apartment", label: "Apartamento" },
                { value: "kitnet", label: "Kitnet / Studio" },
                { value: "other", label: "Outros" },
              ]
            )}

            {renderSelect(
              "sheet-source",
              "Portal",
              sheetDraft.source ?? "",
              (val) =>
                setSheetDraft((prev) => ({
                  ...prev,
                  source: val as ListingSource | "",
                })),
              [
                { value: "", label: "Todos portais" },
                { value: "olx", label: "OLX" },
                { value: "zap", label: "ZAP" },
                { value: "vivareal", label: "VivaReal" },
                { value: "chavesnamao", label: "Chaves na Mão" },
              ]
            )}

            <div>
              <label htmlFor="sheet-min-price" className={SHEET_LABEL_CLASS}>
                Preço mínimo
              </label>
              <input
                id="sheet-min-price"
                type="number"
                min={0}
                placeholder="R$ mín"
                value={sheetDraft.minPrice ?? ""}
                onChange={(e) =>
                  setSheetDraft((prev) => ({
                    ...prev,
                    minPrice: parseOptionalPositiveInt(e.target.value),
                  }))
                }
                className={SHEET_FIELD_CLASS}
              />
            </div>

            <div>
              <label htmlFor="sheet-max-price" className={SHEET_LABEL_CLASS}>
                Preço máximo
              </label>
              <input
                id="sheet-max-price"
                type="number"
                min={0}
                placeholder="R$ máx"
                value={sheetDraft.maxPrice ?? ""}
                onChange={(e) =>
                  setSheetDraft((prev) => ({
                    ...prev,
                    maxPrice: parseOptionalPositiveInt(e.target.value),
                  }))
                }
                className={SHEET_FIELD_CLASS}
              />
            </div>

            {renderSelect(
              "sheet-rooms",
              "Quartos",
              sheetDraft.rooms ? String(sheetDraft.rooms) : "",
              (val) =>
                setSheetDraft((prev) => ({
                  ...prev,
                  rooms: parseOptionalPositiveInt(val),
                })),
              [
                { value: "", label: "Qualquer" },
                { value: "1", label: "1+ quarto" },
                { value: "2", label: "2+ quartos" },
                { value: "3", label: "3+ quartos" },
                { value: "4", label: "4+ quartos" },
              ]
            )}

            {renderSelect(
              "sheet-bathrooms",
              "Banheiros",
              sheetDraft.bathrooms ? String(sheetDraft.bathrooms) : "",
              (val) =>
                setSheetDraft((prev) => ({
                  ...prev,
                  bathrooms: parseOptionalPositiveInt(val),
                })),
              [
                { value: "", label: "Qualquer" },
                { value: "1", label: "1+ banheiro" },
                { value: "2", label: "2+ banheiros" },
                { value: "3", label: "3+ banheiros" },
                { value: "4", label: "4+ banheiros" },
              ]
            )}

            {renderSelect(
              "sheet-parking",
              "Garagem / Vagas",
              sheetDraft.parking ? String(sheetDraft.parking) : "",
              (val) =>
                setSheetDraft((prev) => ({
                  ...prev,
                  parking: parseOptionalPositiveInt(val),
                })),
              [
                { value: "", label: "Qualquer" },
                { value: "1", label: "1+ vaga" },
                { value: "2", label: "2+ vagas" },
                { value: "3", label: "3+ vagas" },
                { value: "4", label: "4+ vagas" },
              ]
            )}

            <div>
              <label htmlFor="sheet-min-area" className={SHEET_LABEL_CLASS}>
                Área mínima (m²)
              </label>
              <input
                id="sheet-min-area"
                type="number"
                min={0}
                placeholder="Ex: 70 m²"
                value={sheetDraft.minArea ?? ""}
                onChange={(e) =>
                  setSheetDraft((prev) => ({
                    ...prev,
                    minArea: parseOptionalPositiveInt(e.target.value),
                  }))
                }
                className={SHEET_FIELD_CLASS}
              />
            </div>

            {renderSelect(
              "sheet-distance",
              "Distância do centro",
              sheetDraft.maxDistanceKm ? String(sheetDraft.maxDistanceKm) : "",
              (val) =>
                setSheetDraft((prev) => ({
                  ...prev,
                  maxDistanceKm: parseOptionalPositiveInt(val),
                })),
              [
                { value: "", label: "Qualquer" },
                { value: "5", label: "Até 5 km" },
                { value: "10", label: "Até 10 km" },
                { value: "15", label: "Até 15 km" },
                { value: "20", label: "Até 20 km" },
                { value: "30", label: "Até 30 km" },
              ]
            )}

            {renderSelect(
              "sheet-sort",
              "Ordenar por",
              sheetDraft.sort,
              (val) =>
                setSheetDraft((prev) => ({
                  ...prev,
                  sort: val as SortOption,
                })),
              [
                { value: "recent", label: "Mais recentes" },
                { value: "price_asc", label: "Menor preço" },
                { value: "price_desc", label: "Maior preço" },
                { value: "price_m2_asc", label: "Menor R$/m²" },
                { value: "distance_asc", label: "Mais perto do centro" },
              ]
            )}
          </div>
        </div>

        <div className="sticky bottom-0 shrink-0 grid grid-cols-2 gap-3 border-t border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] px-4 py-3">
          <button
            type="button"
            onClick={() => {
              onReset();
              onClose();
            }}
            className="inline-flex h-[48px] min-h-[48px] items-center justify-center rounded-token-md border border-[var(--color-border-default)] bg-[var(--color-bg-subtle)] px-4 text-[16px] font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-bg-page)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)]"
          >
            Limpar
          </button>
          <button
            type="button"
            onClick={() => {
              onApply({ ...sheetDraft, page: 1 });
              onClose();
            }}
            className="inline-flex h-[48px] min-h-[48px] items-center justify-center rounded-token-md bg-[var(--color-brand-primary)] px-4 text-[16px] font-medium text-[var(--color-brand-on-primary)] hover:opacity-95 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)]"
          >
            Aplicar filtros
          </button>
        </div>
      </div>
    </div>
  );
};

export default FilterSheetModal;
