import React, { useEffect, useState } from "react";
import {
  fetchGeoLocations,
  ListingFilters,
  ListingSource,
  LocationOption,
  PropertyType,
  SortOption,
} from "../../services/dataService";
import Navbar from "../Navbar/Navbar";
import { PropertyNavbarFiltersProps } from "./PropertyNavbarFilters.types";

const PropertyNavbarFilters: React.FC<PropertyNavbarFiltersProps> = ({
  filters,
  onFilterChange,
  onResetFilters,
  navbarEndButton,
}) => {
  const [draft, setDraft] = useState<ListingFilters>(filters);
  const [locations, setLocations] = useState<LocationOption[]>([]);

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

  const parseOptionalInt = (raw: string): number | null => {
    if (!raw.trim()) return null;
    const n = Number.parseInt(raw, 10);
    return Number.isFinite(n) && n > 0 ? n : null;
  };

  const applyDraft = (patch?: Partial<ListingFilters>) => {
    onFilterChange({
      ...draft,
      ...patch,
      page: 1,
    });
  };

  const controls = [
    <input
      key="search"
      type="text"
      list="campinas-neighborhoods"
      className="input input-bordered input-sm w-48 lg:w-56"
      placeholder="Bairro ou endereço..."
      value={draft.q}
      onChange={(e) => setDraft((prev) => ({ ...prev, q: e.target.value }))}
      onKeyDown={(e) => {
        if (e.key === "Enter") applyDraft();
      }}
      aria-label="Buscar por bairro ou endereço"
    />,
    <datalist key="datalist" id="campinas-neighborhoods">
      {locations.map((loc) => (
        <option key={loc.label} value={loc.label} />
      ))}
    </datalist>,
    <div key="price" className="flex items-center gap-1">
      <input
        type="number"
        min={0}
        className="input input-bordered input-sm w-24"
        placeholder="R$ mín"
        value={draft.minPrice ?? ""}
        onChange={(e) =>
          setDraft((prev) => ({ ...prev, minPrice: parseOptionalInt(e.target.value) }))
        }
        onKeyDown={(e) => {
          if (e.key === "Enter") applyDraft();
        }}
        aria-label="Preço mínimo"
      />
      <span className="text-xs opacity-60">–</span>
      <input
        type="number"
        min={0}
        className="input input-bordered input-sm w-24"
        placeholder="R$ máx"
        value={draft.maxPrice ?? ""}
        onChange={(e) =>
          setDraft((prev) => ({ ...prev, maxPrice: parseOptionalInt(e.target.value) }))
        }
        onKeyDown={(e) => {
          if (e.key === "Enter") applyDraft();
        }}
        aria-label="Preço máximo"
      />
    </div>,
    <select
      key="propertyType"
      className="select select-bordered select-sm"
      value={draft.propertyType ?? ""}
      onChange={(e) => {
        const propertyType = e.target.value as PropertyType | "";
        setDraft((prev) => ({ ...prev, propertyType }));
        applyDraft({ propertyType });
      }}
      aria-label="Tipo de imóvel"
    >
      <option value="">Todos os tipos</option>
      <option value="house">Casa</option>
      <option value="apartment">Apartamento</option>
      <option value="kitnet">Kitnet / Studio</option>
      <option value="other">Outros</option>
    </select>,
    <select
      key="rooms"
      className="select select-bordered select-sm"
      value={draft.rooms ?? ""}
      onChange={(e) => {
        const rooms = parseOptionalInt(e.target.value);
        setDraft((prev) => ({ ...prev, rooms }));
        applyDraft({ rooms });
      }}
      aria-label="Mínimo de quartos"
    >
      <option value="">Quartos</option>
      <option value="1">1+ quarto</option>
      <option value="2">2+ quartos</option>
      <option value="3">3+ quartos</option>
      <option value="4">4+ quartos</option>
    </select>,
    <select
      key="parking"
      className="select select-bordered select-sm"
      value={draft.parking ?? ""}
      onChange={(e) => {
        const parking = parseOptionalInt(e.target.value);
        setDraft((prev) => ({ ...prev, parking }));
        applyDraft({ parking });
      }}
      aria-label="Mínimo de vagas de garagem"
    >
      <option value="">Garagem</option>
      <option value="1">1+ vaga</option>
      <option value="2">2+ vagas</option>
      <option value="3">3+ vagas</option>
      <option value="4">4+ vagas</option>
    </select>,
    <select
      key="distance"
      className="select select-bordered select-sm"
      value={draft.maxDistanceKm ?? ""}
      onChange={(e) => {
        const maxDistanceKm = parseOptionalInt(e.target.value);
        setDraft((prev) => ({ ...prev, maxDistanceKm }));
        applyDraft({ maxDistanceKm });
      }}
      aria-label="Distância máxima do centro"
    >
      <option value="">Distância</option>
      <option value="5">Até 5 km</option>
      <option value="10">Até 10 km</option>
      <option value="15">Até 15 km</option>
      <option value="20">Até 20 km</option>
      <option value="30">Até 30 km</option>
    </select>,
    <select
      key="source"
      className="select select-bordered select-sm"
      value={draft.source ?? ""}
      onChange={(e) => {
        const source = e.target.value as ListingSource | "";
        setDraft((prev) => ({ ...prev, source }));
        applyDraft({ source });
      }}
      aria-label="Fonte"
    >
      <option value="">Todos portais</option>
      <option value="olx">OLX</option>
      <option value="zap">ZAP</option>
      <option value="vivareal">VivaReal</option>
      <option value="chavesnamao">Chaves na Mão</option>
    </select>,
    <select
      key="sort"
      className="select select-bordered select-sm"
      value={draft.sort}
      onChange={(e) => {
        const sort = e.target.value as SortOption;
        setDraft((prev) => ({ ...prev, sort }));
        applyDraft({ sort });
      }}
      aria-label="Ordenar por"
    >
      <option value="recent">Mais recentes</option>
      <option value="price_asc">Menor preço</option>
      <option value="price_desc">Maior preço</option>
      <option value="price_m2_asc">Menor R$/m²</option>
      <option value="distance_asc">Mais perto do centro</option>
    </select>,
    <button
      key="apply"
      type="button"
      className="btn btn-primary btn-sm"
      onClick={() => applyDraft()}
    >
      Filtrar
    </button>,
    <button
      key="reset"
      type="button"
      className="btn btn-ghost btn-sm"
      onClick={onResetFilters}
    >
      Limpar
    </button>,
  ];

  return (
    <Navbar
      navbarEndButton={navbarEndButton}
      removeHomeButton
      links={controls}
    />
  );
};

export default PropertyNavbarFilters;
