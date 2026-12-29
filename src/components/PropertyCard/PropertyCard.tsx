import { MapPin } from "lucide-react";
import React, { memo, useState } from "react";
import defaultImage from "../../assets/mcmv.png";
import {
  formatBrlFromCents,
  formatRelativeDate,
  Listing,
} from "../../services/dataService";

export interface PropertyCardProps {
  property: Listing;
}

const SOURCE_LABELS: Record<Listing["source"], string> = {
  olx: "OLX",
  zap: "ZAP",
  vivareal: "VivaReal",
  chavesnamao: "Chaves na Mão",
};

const PROPERTY_TYPE_LABELS: Record<Listing["propertyType"], string> = {
  house: "Casa",
  apartment: "Apto",
  kitnet: "Kitnet",
  other: "Imóvel",
};

const PropertyCard: React.FC<PropertyCardProps> = memo(({ property }) => {
  const [imgIndex, setImgIndex] = useState(0);
  const validImages =
    Array.isArray(property.images) && property.images.length > 0
      ? property.images
      : [defaultImage];

  const safeIndex = imgIndex % validImages.length;
  const currentImage = validImages[safeIndex] || defaultImage;

  const isRecent = (() => {
    const refDate = property.publishedAt || property.firstSeenAt;
    if (!refDate) return false;
    const diffHours = (Date.now() - new Date(refDate).getTime()) / (1000 * 60 * 60);
    return Number.isFinite(diffHours) && diffHours >= 0 && diffHours <= 48;
  })();

  const hasPriceDrop =
    property.previousPriceCents !== null &&
    property.priceCents !== null &&
    property.priceCents < property.previousPriceCents;

  const pricePerM2 =
    property.priceCents && property.areaM2 && property.areaM2 > 0
      ? Math.round(property.priceCents / 100 / property.areaM2)
      : null;

  const specs = [
    property.areaM2 ? `${Math.round(property.areaM2)} m²` : null,
    property.rooms
      ? `${property.rooms} ${property.rooms > 1 ? "quartos" : "quarto"}`
      : null,
    property.bathrooms
      ? `${property.bathrooms} ${property.bathrooms > 1 ? "banheiros" : "banheiro"}`
      : null,
    property.parkingSpaces
      ? `${property.parkingSpaces} ${property.parkingSpaces > 1 ? "vagas" : "vaga"}`
      : null,
  ]
    .filter(Boolean)
    .join(" • ");

  const relativeDate = formatRelativeDate(
    property.publishedAt || property.firstSeenAt
  );

  const locationLabel = property.neighborhood
    ? `${property.neighborhood}${property.city ? `, ${property.city}` : ""}`
    : property.addressRaw || "Localização não informada";

  const extraFees = [
    property.condoFeeCents
      ? `Cond. ${formatBrlFromCents(property.condoFeeCents)}`
      : null,
    property.iptuCents ? `IPTU ${formatBrlFromCents(property.iptuCents)}` : null,
  ]
    .filter(Boolean)
    .join(" • ");

  return (
    <article className="card w-full sm:w-80 bg-base-100 shadow-xl border border-base-200 overflow-hidden">
      <figure className="relative h-48 w-full bg-base-300">
        <img
          src={currentImage}
          alt={property.title || locationLabel}
          className="w-full h-48 object-cover"
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={(e) => {
            if (e.currentTarget.dataset.fallback !== "1") {
              e.currentTarget.dataset.fallback = "1";
              e.currentTarget.src = defaultImage;
            }
          }}
        />
        <div className="absolute top-2 left-2 flex gap-1 flex-wrap">
          <span className="badge badge-neutral badge-sm">
            {SOURCE_LABELS[property.source] || property.source}
          </span>
          <span className="badge badge-ghost badge-sm bg-base-100/90">
            {PROPERTY_TYPE_LABELS[property.propertyType] || "Imóvel"}
          </span>
          {isRecent && <span className="badge badge-success badge-sm">Novo</span>}
          {hasPriceDrop && (
            <span className="badge badge-warning badge-sm">Baixou</span>
          )}
        </div>
        {validImages.length > 1 && (
          <div className="absolute inset-x-2 top-1/2 -translate-y-1/2 flex justify-between">
            <button
              type="button"
              aria-label="Foto anterior"
              className="btn btn-circle btn-xs bg-base-100/80 border-0"
              onClick={() =>
                setImgIndex(
                  (prev) => (prev - 1 + validImages.length) % validImages.length
                )
              }
            >
              ❮
            </button>
            <button
              type="button"
              aria-label="Próxima foto"
              className="btn btn-circle btn-xs bg-base-100/80 border-0"
              onClick={() =>
                setImgIndex((prev) => (prev + 1) % validImages.length)
              }
            >
              ❯
            </button>
          </div>
        )}
        {validImages.length > 1 && (
          <span className="badge badge-xs bg-base-100/80 border-0 absolute bottom-2 right-2">
            {safeIndex + 1}/{validImages.length}
          </span>
        )}
      </figure>

      <div className="card-body p-4 gap-1.5">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="card-title text-lg">
            {formatBrlFromCents(property.priceCents)}
            {property.transactionType === "rent" && property.priceCents && (
              <span className="text-xs font-normal opacity-70">/mês</span>
            )}
          </h2>
          {pricePerM2 && property.transactionType === "sale" && (
            <span className="text-xs opacity-60">
              R$ {pricePerM2.toLocaleString("pt-BR")}/m²
            </span>
          )}
        </div>

        {hasPriceDrop && property.previousPriceCents && (
          <p className="text-xs line-through opacity-50">
            Antes: {formatBrlFromCents(property.previousPriceCents)}
          </p>
        )}

        {extraFees && <p className="text-xs opacity-70">{extraFees}</p>}

        {property.distanceToCenterKm !== null && (
          <p className="text-xs font-medium text-primary inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{property.distanceToCenterKm.toFixed(1)} km do centro</span>
          </p>
        )}

        <p className="text-sm font-medium min-h-[1.25rem]">
          {specs || "Detalhes não informados"}
        </p>

        <p className="text-sm text-base-content/70 line-clamp-2">
          {locationLabel}
        </p>

        <div className="card-actions items-center justify-between mt-2 pt-2 border-t border-base-200">
          <span className="text-xs opacity-60">
            {relativeDate ? `Atualizado ${relativeDate}` : ""}
          </span>
          <a
            href={property.canonicalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary btn-sm"
          >
            Ver anúncio
          </a>
        </div>
      </div>
    </article>
  );
});

PropertyCard.displayName = "PropertyCard";

export default PropertyCard;
