"use client";

import { useState } from "react";
import Link from "next/link";

import { HomeIcon, MapPinIcon } from "@/components/ui/icons";
import { RatingStars } from "@/components/ui/RatingStars";
import type { Property, PropertyRating } from "@/services/properties";
import { cx } from "@/utils/classNames";
import { formatDistance, formatPrice } from "@/utils/format";

import styles from "./LandlordPropertyCard.module.css";

const VISIBLE_AMENITIES = 3;

const MEDIA_TONES = [
  styles.mediaBlue,
  styles.mediaGreen,
  styles.mediaLilac,
];

export interface LandlordPropertyCardProps {
  property: Property;
  index: number;
  rating: PropertyRating | null;
  pending: boolean;
  onToggleAvailability: (property: Property) => Promise<void>;
  onDelete: (property: Property) => Promise<void>;
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function LandlordPropertyCard({
  property,
  index,
  rating,
  pending,
  onToggleAvailability,
  onDelete,
}: LandlordPropertyCardProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const amenities = property.amenities ?? [];
  const hiddenAmenities = amenities.length - VISIBLE_AMENITIES;
  const typeLabel = property.propertyType?.name
    ? capitalize(property.propertyType.name)
    : "Vivienda";

  async function handleConfirmDelete() {
    await onDelete(property);
    setConfirmingDelete(false);
  }

  return (
    <article className={styles.card}>
      <div className={styles.row}>
        <div
          className={cx(styles.media, MEDIA_TONES[index % MEDIA_TONES.length])}
          aria-hidden="true"
        >
          <HomeIcon size={72} />
        </div>

        <div className={styles.info}>
          <div className={styles.badges}>
            <span className={cx(styles.pill, styles.typePill)}>
              {typeLabel}
            </span>
            <span
              className={cx(
                styles.pill,
                property.available
                  ? styles.availablePill
                  : styles.unavailablePill,
              )}
            >
              {property.available ? "Disponible" : "No disponible"}
            </span>
          </div>

          <h3 className={styles.title}>
            <Link
              href={`/properties/${property.id}`}
              className={styles.titleLink}
            >
              {property.name}
            </Link>
          </h3>

          <p className={styles.address}>
            <MapPinIcon size={16} />
            <span>{property.address}</span>
          </p>

          <p className={styles.description}>{property.description}</p>

          {amenities.length > 0 ? (
            <ul className={styles.amenities} aria-label="Amenidades">
              {amenities.slice(0, VISIBLE_AMENITIES).map((amenity) => (
                <li key={amenity.id} className={styles.amenityPill}>
                  {amenity.name}
                </li>
              ))}
              {hiddenAmenities > 0 ? (
                <li className={styles.amenityPill}>+{hiddenAmenities}</li>
              ) : null}
            </ul>
          ) : null}
        </div>

        <div className={styles.side}>
          <div className={styles.metrics}>
            {rating ? (
              <RatingStars
                value={rating.average}
                count={rating.count}
                size="sm"
              />
            ) : null}

            <p className={styles.price}>
              {formatPrice(property.price)}
              <span className={styles.period}> / mes</span>
            </p>

            <span className={cx(styles.pill, styles.distancePill)}>
              {formatDistance(property.distanceToCampus)} del campus
            </span>
          </div>

          <div className={styles.actions}>
            <button
              type="button"
              className={cx(
                styles.availabilityButton,
                property.available
                  ? styles.markUnavailable
                  : styles.markAvailable,
              )}
              disabled={pending}
              aria-busy={pending}
              onClick={() => void onToggleAvailability(property)}
            >
              {pending
                ? "Guardando..."
                : property.available
                  ? "Marcar no disponible"
                  : "Marcar disponible"}
            </button>

            <Link
              href={`/landlord/${property.id}/edit`}
              className={styles.editLink}
            >
              <svg
                viewBox="0 0 24 24"
                width="16"
                height="16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
              </svg>
              <span>Editar</span>
            </Link>

            <button
              type="button"
              className={styles.deleteTrigger}
              disabled={pending}
              onClick={() => setConfirmingDelete((current) => !current)}
            >
              Eliminar
            </button>
          </div>
        </div>
      </div>

      {confirmingDelete ? (
        <div className={styles.confirmBar} role="alert">
          <p className={styles.confirmText}>
            ¿Eliminar <strong>{property.name}</strong>? Esta acción es
            definitiva y borrará también sus reseñas, favoritos y análisis de
            ambiente.
          </p>
          <div className={styles.confirmActions}>
            <button
              type="button"
              className={styles.confirmDelete}
              disabled={pending}
              onClick={() => void handleConfirmDelete()}
            >
              {pending ? "Eliminando..." : "Confirmar eliminación"}
            </button>
            <button
              type="button"
              className={styles.confirmCancel}
              disabled={pending}
              onClick={() => setConfirmingDelete(false)}
            >
              Cancelar
            </button>
          </div>
        </div>
      ) : null}
    </article>
  );
}
