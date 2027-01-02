import { ArrowRight, ChevronLeft, ChevronRight, MapPin } from "lucide-react";
import React, { memo, useState } from "react";
import defaultImage from "../../assets/mcmv.png";
import { formatRelativeDate, Listing } from "../../services/dataService";
import {
  formatExtraFees,
  formatListingPrice,
  formatLocationLabel,
  formatPreviousPriceLabel,
  formatPricePerM2,
  formatPropertySpecs,
  getValidImages,
  isRecentListing,
  PROPERTY_TYPE_LABELS,
  SOURCE_LABELS,
} from "./propertyCardHelpers";

export interface PropertyCardProps {
  property: Listing;
}

const PropertyCard: React.FC<PropertyCardProps> = memo(({ property }) => {
  const [imgIndex, setImgIndex] = useState(0);
  const [failedSrcs, setFailedSrcs] = useState<Record<string, true>>({});

  const validImages = getValidImages(property.images, defaultImage);
  const safeIndex = imgIndex % validImages.length;
  const rawImage = validImages[safeIndex] || defaultImage;
  const currentImage = failedSrcs[rawImage] ? defaultImage : rawImage;

  const isRecent = isRecentListing(property.publishedAt, property.firstSeenAt);
  const previousPriceLabel = formatPreviousPriceLabel(property);
  const priceDisplay = formatListingPrice(
    property.priceCents,
    property.transactionType
  );
  const pricePerM2Label = formatPricePerM2(
    property.priceCents,
    property.areaM2,
    property.transactionType
  );
  const specs = formatPropertySpecs(property);
  const locationLabel = formatLocationLabel(property);
  const extraFees = formatExtraFees(property.condoFeeCents, property.iptuCents);
  const relativeDate = formatRelativeDate(
    property.publishedAt || property.firstSeenAt
  );

  return (
    <article
      data-testid="property-card"
      className="flex h-full w-full flex-col overflow-hidden rounded-token-md border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] text-[var(--color-text-primary)] transition-shadow hover:shadow-md"
    >
      <figure className="relative h-48 w-full shrink-0 overflow-hidden bg-[var(--color-bg-subtle)]">
        <img
          src={currentImage}
          alt={property.title || locationLabel}
          className="h-full w-full object-cover"
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => {
            if (rawImage !== defaultImage && !failedSrcs[rawImage]) {
              setFailedSrcs((prev) => ({ ...prev, [rawImage]: true }));
            }
          }}
        />

        <div className="pointer-events-none absolute top-2.5 left-2.5 right-2.5 flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center rounded-token-sm bg-[var(--color-overlay-badge-dark)] px-2.5 py-1 text-[12px] font-semibold leading-none text-[var(--color-overlay-on-badge-dark)]">
            {SOURCE_LABELS[property.source] || property.source}
          </span>
          <span className="inline-flex items-center rounded-token-sm border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-2.5 py-1 text-[12px] font-semibold leading-none text-[var(--color-text-primary)] shadow-sm">
            {PROPERTY_TYPE_LABELS[property.propertyType] || "Imóvel"}
          </span>
          {isRecent && (
            <span className="inline-flex items-center rounded-token-sm bg-[var(--color-status-success-soft)] px-2.5 py-1 text-[12px] font-semibold leading-none text-[var(--color-status-success)]">
              Novo
            </span>
          )}
          {previousPriceLabel && (
            <span className="inline-flex items-center rounded-token-sm bg-[var(--color-brand-accent-soft)] px-2.5 py-1 text-[12px] font-semibold leading-none text-[var(--color-brand-accent)]">
              Baixou
            </span>
          )}
        </div>

        {validImages.length > 1 && (
          <>
            <div className="pointer-events-none absolute inset-x-2 top-1/2 flex -translate-y-1/2 items-center justify-between">
              <button
                type="button"
                aria-label="Foto anterior"
                className="pointer-events-auto inline-flex h-[44px] w-[44px] min-h-[44px] min-w-[44px] xl:h-9 xl:w-9 xl:min-h-[36px] xl:min-w-[36px] items-center justify-center rounded-full bg-[var(--color-overlay-badge-dark)] text-[var(--color-overlay-on-badge-dark)] transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)]"
                onClick={() =>
                  setImgIndex(
                    (prev) => (prev - 1 + validImages.length) % validImages.length
                  )
                }
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Próxima foto"
                className="pointer-events-auto inline-flex h-[44px] w-[44px] min-h-[44px] min-w-[44px] xl:h-9 xl:w-9 xl:min-h-[36px] xl:min-w-[36px] items-center justify-center rounded-full bg-[var(--color-overlay-badge-dark)] text-[var(--color-overlay-on-badge-dark)] transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)]"
                onClick={() =>
                  setImgIndex((prev) => (prev + 1) % validImages.length)
                }
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <span
              data-testid="photo-counter"
              className="pointer-events-none absolute bottom-2.5 right-2.5 inline-flex items-center rounded-token-sm bg-[var(--color-overlay-badge-dark)] px-2 py-1 text-[12px] font-semibold leading-none text-[var(--color-overlay-on-badge-dark)]"
            >
              {safeIndex + 1}/{validImages.length}
            </span>
          </>
        )}
      </figure>

      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-[20px] font-semibold leading-[1.2] text-[var(--color-text-primary)]">
            {priceDisplay.amount}
            {priceDisplay.suffix && (
              <span className="font-semibold text-[var(--color-text-primary)]">
                {priceDisplay.suffix}
              </span>
            )}
          </h2>
          {pricePerM2Label && (
            <span className="shrink-0 whitespace-nowrap text-[12px] font-medium text-[var(--color-text-secondary)]">
              {pricePerM2Label}
            </span>
          )}
        </div>

        {previousPriceLabel && (
          <p className="text-[12px] font-medium text-[var(--color-text-secondary)] line-through">
            {previousPriceLabel}
          </p>
        )}

        {extraFees && (
          <p className="text-[12px] text-[var(--color-text-secondary)]">
            {extraFees}
          </p>
        )}

        {property.distanceToCenterKm !== null && (
          <p className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--color-brand-primary)]">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{property.distanceToCenterKm.toFixed(1)} km do centro</span>
          </p>
        )}

        <p className="text-[14px] font-medium text-[var(--color-text-primary)]">
          {specs}
        </p>

        <p className="line-clamp-2 text-[14px] text-[var(--color-text-secondary)]">
          {locationLabel}
        </p>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-[var(--color-border-subtle)] pt-3">
          <span className="text-[12px] text-[var(--color-text-secondary)]">
            {relativeDate ? `Atualizado ${relativeDate}` : ""}
          </span>
          <a
            href={property.canonicalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-[44px] min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-token-md bg-[var(--color-brand-primary)] px-4 text-[14px] font-semibold text-[var(--color-brand-on-primary)] whitespace-nowrap transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)]"
          >
            <span>Ver anúncio</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </a>
        </div>
      </div>
    </article>
  );
});

PropertyCard.displayName = "PropertyCard";

export default PropertyCard;
