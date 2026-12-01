"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

import PropertyMapLoader from "@/components/PropertyMapLoader";
import Spinner from "@/components/Spinner";
import { AppNavbar } from "@/components/layout/AppNavbar";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Footer } from "@/components/ui/Footer";
import { ChevronLeftIcon, HomeIcon, StarIcon } from "@/components/ui/icons";
import { RatingStars } from "@/components/ui/RatingStars";
import { footer } from "@/content/landing";
import { FAVORITES_ROLES } from "@/content/navigation";
import { useAsync } from "@/hooks/useAsync";
import { useFavorites } from "@/hooks/useFavorites";
import { ApiError } from "@/services/api";
import {
  getPropertyById,
  getPropertyReviews,
  getPropertyVibe,
  type Property,
  type PropertyReview,
  type VibeAnalysis,
} from "@/services/properties";
import { useSessionStore } from "@/stores/useSessionStore";
import { cx } from "@/utils/classNames";
import { formatDistance, formatPrice } from "@/utils/format";

import { FavoriteButton } from "./FavoriteButton";
import { FavoritesNotice } from "./FavoritesNotice";
import { ReviewForm } from "./ReviewForm";
import styles from "./PropertyDetailView.module.css";

interface PropertyDetailData {
  property: Property | null;
  notFound: boolean;
  reviews: PropertyReview[];
  vibe: VibeAnalysis | null;
}

export interface PropertyDetailViewProps {
  propertyId: number;
}

async function loadPropertyDetail(
  propertyId: number,
): Promise<PropertyDetailData> {
  let property: Property;

  try {
    property = await getPropertyById(propertyId);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return { property: null, notFound: true, reviews: [], vibe: null };
    }

    throw error;
  }

  const [reviewsResult, vibeResult] = await Promise.allSettled([
    getPropertyReviews(propertyId),
    getPropertyVibe(propertyId),
  ]);

  return {
    property,
    notFound: false,
    reviews: reviewsResult.status === "fulfilled" ? reviewsResult.value : [],
    vibe: vibeResult.status === "fulfilled" ? vibeResult.value : null,
  };
}

function getInitials(name: string): string {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "E"
  );
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function formatReviewDate(isoDate: string): string | null {
  const date = new Date(isoDate);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date.toLocaleDateString("es-CO", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function sortByCreatedAtDesc(reviews: PropertyReview[]): PropertyReview[] {
  return [...reviews].sort((a, b) => {
    const timeA = Date.parse(a.createdAt);
    const timeB = Date.parse(b.createdAt);

    if (Number.isNaN(timeA) || Number.isNaN(timeB)) {
      return b.id - a.id;
    }

    return timeB - timeA;
  });
}

export function PropertyDetailView({ propertyId }: PropertyDetailViewProps) {
  const user = useSessionStore((state) => state.user);
  const role = useSessionStore((state) => state.role);
  const favorites = useFavorites();

  const detailQuery = useAsync(
    () => loadPropertyDetail(propertyId),
    `property-detail:${propertyId}`,
  );
  const [addedReviews, setAddedReviews] = useState<PropertyReview[]>([]);

  const reviews = useMemo(() => {
    const baseReviews = detailQuery.data?.reviews ?? [];
    const localReviews = addedReviews.filter(
      (review) => review.propertyId === propertyId,
    );
    const byId = new Map<number, PropertyReview>();

    for (const review of [...localReviews, ...baseReviews]) {
      byId.set(review.id, review);
    }

    return sortByCreatedAtDesc(Array.from(byId.values()));
  }, [addedReviews, detailQuery.data, propertyId]);

  const ratingSummary = useMemo(() => {
    if (reviews.length === 0) return null;

    const sum = reviews.reduce((total, item) => total + item.rating, 0);

    return {
      average: sum / reviews.length,
      count: reviews.length,
    };
  }, [reviews]);

  const hasUserReviewed = useMemo(() => {
    if (!user) return false;

    const currentUserId = Number(user.id);

    return reviews.some((review) => {
      const authorId = review.userId ?? review.user?.id;
      return authorId !== undefined && Number(authorId) === currentUserId;
    });
  }, [reviews, user]);

  const canUseFavorites =
    role !== null &&
    FAVORITES_ROLES.includes(role) &&
    favorites.status === "ready";

  function handleReviewCreated(created: PropertyReview) {
    setAddedReviews((current) => [created, ...current]);
  }

  let body;

  if (detailQuery.status === "loading") {
    body = <Spinner message="Cargando información de la propiedad..." />;
  } else if (detailQuery.status === "error" || !detailQuery.data) {
    body = (
      <EmptyState
        tone="error"
        title="No pudimos cargar esta propiedad"
        description={detailQuery.error ?? undefined}
        action={
          <Button variant="accent" size="sm" onClick={detailQuery.retry}>
            Reintentar
          </Button>
        }
      />
    );
  } else if (detailQuery.data.notFound || !detailQuery.data.property) {
    body = (
      <EmptyState
        icon={<HomeIcon size={26} />}
        title="Propiedad no encontrada"
        description="La vivienda que buscas no existe o fue retirada de la plataforma."
        action={
          <ButtonLink href="/properties" variant="accent" size="sm">
            Volver a propiedades
          </ButtonLink>
        }
      />
    );
  } else {
    const { property, vibe } = detailQuery.data;
    const typeName = property.propertyType?.name
      ? capitalize(property.propertyType.name)
      : "Vivienda";
    const characteristics = property.characteristics ?? [];
    const amenities = property.amenities ?? [];

    const vibeItems = vibe
      ? [
          { label: "Ambiente estudiantil", value: vibe.studentDensity },
          { label: "Vida nocturna", value: vibe.nightlife },
          { label: "Lugares para estudiar", value: vibe.studySpots },
          { label: "Tranquilidad", value: vibe.quietness },
          { label: "Servicios esenciales", value: vibe.essentialSpots },
        ]
      : [];

    body = (
      <>
        <div className={styles.notices}>
          <FavoritesNotice favorites={favorites} />
        </div>

        <section className={styles.heroCard} aria-label="Detalle de propiedad">
          <div className={styles.media}>
            <HomeIcon size={136} className={styles.mediaIcon} />
            {canUseFavorites ? (
              <FavoriteButton
                className={styles.favorite}
                propertyName={property.name}
                active={favorites.isFavorite(property.id)}
                pending={favorites.isPending(property.id)}
                onToggle={() => void favorites.toggleFavorite(property.id)}
              />
            ) : null}
          </div>

          <div className={styles.info}>
            <div className={styles.badges}>
              <Badge tone="type" size="sm">
                {typeName}
              </Badge>
              <Badge tone={property.available ? "success" : "muted"} size="sm">
                {property.available ? "Disponible" : "No disponible"}
              </Badge>
            </div>

            <div className={styles.titleGroup}>
              <h1 className={styles.title}>{property.name}</h1>
              <p className={styles.location}>
                {property.address} · {formatDistance(property.distanceToCampus)}{" "}
                del campus
              </p>
            </div>

            {ratingSummary ? (
              <RatingStars
                value={ratingSummary.average}
                count={ratingSummary.count}
                size="md"
              />
            ) : (
              <p className={styles.noRating}>Sin reseñas todavía</p>
            )}

            <p className={styles.price}>
              {formatPrice(property.price)}{" "}
              <span className={styles.period}>/ mes</span>
            </p>

            <p className={styles.description}>{property.description}</p>

            <div className={styles.infoBlock}>
              <h2 className={cx(styles.infoHeading, styles.headingBlue)}>
                Características
              </h2>
              {characteristics.length > 0 ? (
                <ul className={styles.chipList} aria-label="Características">
                  {characteristics.map((item, index) => (
                    <li key={`${item}-${index}`}>
                      <Badge size="sm" className={styles.chipBlue}>
                        {item}
                      </Badge>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className={styles.mutedText}>
                  No hay características adicionales registradas.
                </p>
              )}
            </div>

            <div className={styles.infoBlock}>
              <h2 className={cx(styles.infoHeading, styles.headingOrange)}>
                Amenidades
              </h2>
              {amenities.length > 0 ? (
                <ul className={styles.chipList} aria-label="Amenidades">
                  {amenities.map((amenity) => (
                    <li key={amenity.id}>
                      <Badge size="sm" className={styles.chipOrange}>
                        {amenity.name}
                      </Badge>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className={styles.mutedText}>
                  No hay amenidades registradas.
                </p>
              )}
            </div>

            <div className={styles.infoBlock}>
              <h2 className={cx(styles.infoHeading, styles.headingCrimson)}>
                Condiciones del contrato
              </h2>
              <p className={styles.contractText}>
                {property.contractConditions ||
                  "Consulta las condiciones del contrato con el arrendador."}
              </p>
            </div>
          </div>
        </section>

        <section
          className={styles.middleGrid}
          aria-label="Ambiente y ubicación de la propiedad"
        >
          <div>
            <h2 className={styles.vibeTitle}>Analizador de ambiente</h2>

            {vibeItems.length > 0 ? (
              <div className={styles.vibeList}>
                {vibeItems.map((item) => {
                  const clamped = Math.min(Math.max(item.value, 0), 5);
                  const percent = (clamped / 5) * 100;

                  return (
                    <div key={item.label} className={styles.vibeRow}>
                      <div className={styles.vibeHeader}>
                        <span className={styles.vibeLabel}>{item.label}</span>
                        <span className={styles.vibeValue}>
                          {clamped} de 5
                        </span>
                      </div>
                      <div
                        className={styles.vibeTrack}
                        role="progressbar"
                        aria-label={item.label}
                        aria-valuenow={clamped}
                        aria-valuemin={0}
                        aria-valuemax={5}
                      >
                        <div
                          className={styles.vibeFill}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className={styles.vibeEmpty}>
                No hay un análisis de ambiente registrado para esta vivienda.
              </p>
            )}
          </div>

          <div className={styles.mapSection}>
            <div className={styles.mapFrame}>
              <PropertyMapLoader
                latitude={property.latitude}
                longitude={property.longitude}
                name={property.name}
                className={styles.mapCanvas}
              />
            </div>
            <p className={styles.mapNote}>
              Ubicación de demostración, no verificada
            </p>
          </div>
        </section>

        <section
          className={styles.reviewsSection}
          aria-labelledby="reviews-title"
        >
          <h2 id="reviews-title" className={styles.reviewsTitle}>
            Reseñas ({reviews.length})
          </h2>

          {reviews.length > 0 ? (
            <ul className={styles.reviewsGrid}>
              {reviews.map((review, index) => {
                const authorName =
                  review.user?.fullName ??
                  review.user?.username ??
                  "Estudiante";
                const formattedDate = formatReviewDate(review.createdAt);

                return (
                  <li
                    key={review.id}
                    className={cx(
                      styles.reviewCard,
                      index % 2 === 0 ? styles.reviewBlue : styles.reviewGreen,
                    )}
                  >
                    <div className={styles.reviewAvatar} aria-hidden="true">
                      {getInitials(authorName)}
                    </div>

                    <div className={styles.reviewBody}>
                      <h3 className={styles.reviewAuthor}>{authorName}</h3>
                      <p className={styles.reviewComment}>“{review.comment}”</p>
                      {formattedDate ? (
                        <p className={styles.reviewDate}>{formattedDate}</p>
                      ) : null}
                    </div>

                    <div
                      className={styles.reviewScore}
                      aria-label={`${review.rating} de 5 estrellas`}
                    >
                      <StarIcon size={76} />
                      <span
                        className={styles.reviewScoreNumber}
                        aria-hidden="true"
                      >
                        {review.rating}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState
              title="Aún no hay reseñas para esta vivienda"
              description="Cuando los estudiantes publiquen su opinión, aparecerá aquí."
            />
          )}

          <ReviewForm
            key={property.id}
            propertyId={property.id}
            hasUserReviewed={hasUserReviewed}
            onCreated={handleReviewCreated}
          />
        </section>
      </>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.panel}>
        <AppNavbar activeHref="/properties" />

        <main className={styles.main}>
          <Link href="/properties" className={styles.backLink}>
            <span className={styles.backCircle} aria-hidden="true">
              <ChevronLeftIcon size={24} />
            </span>
            <span className={styles.backLabel}>Seguir buscando</span>
          </Link>

          {body}
        </main>
      </div>

      <Footer
        tagline={footer.tagline}
        columns={footer.columns}
        contact={footer.contact}
        copyright={footer.copyright}
      />
    </div>
  );
}
