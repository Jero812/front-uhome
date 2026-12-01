"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

import Spinner from "@/components/Spinner";
import { AppNavbar } from "@/components/layout/AppNavbar";
import { Button, ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Footer } from "@/components/ui/Footer";
import { HomeIcon } from "@/components/ui/icons";
import { Pagination } from "@/components/ui/Pagination";
import { footer } from "@/content/landing";
import { useAsync } from "@/hooks/useAsync";
import { ApiError } from "@/services/api";
import {
  deleteProperty,
  getAllReviews,
  getMyProperties,
  updateProperty,
} from "@/services/landlordProperties";
import type {
  Property,
  PropertyRating,
  PropertyReview,
} from "@/services/properties";
import { notify } from "@/stores/useNotificationStore";
import { useSessionStore } from "@/stores/useSessionStore";
import { cx } from "@/utils/classNames";

import { LandlordPropertyCard } from "./LandlordPropertyCard";
import styles from "./LandlordDashboardView.module.css";

const LANDLORD_PAGE_SIZE = 6;

interface LandlordDashboardData {
  properties: Property[];
  reviews: PropertyReview[];
}

async function loadLandlordDashboard(): Promise<LandlordDashboardData> {
  const properties = await getMyProperties();
  const reviews = await getAllReviews().catch(() => []);

  return { properties, reviews };
}

function formatAverageRating(value: number): string {
  return value.toLocaleString("es-CO", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}

function getActionErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) {
    if (error.status === 403) {
      return "No tienes permiso para modificar esta propiedad.";
    }

    if (error.message) {
      return error.message;
    }
  }

  return fallback;
}

export function LandlordDashboardView() {
  const user = useSessionStore((state) => state.user);
  const firstName = user?.fullName?.trim().split(/\s+/)[0] ?? "";

  const query = useAsync(loadLandlordDashboard, "landlord-dashboard");
  const [overrides, setOverrides] = useState<Record<number, Property>>({});
  const [deletedIds, setDeletedIds] = useState<ReadonlySet<number>>(
    () => new Set(),
  );
  const [pendingIds, setPendingIds] = useState<ReadonlySet<number>>(
    () => new Set(),
  );
  const [page, setPage] = useState(1);

  const properties = useMemo(() => {
    const base = query.data?.properties ?? [];

    return base
      .filter((property) => !deletedIds.has(property.id))
      .map((property) => overrides[property.id] ?? property);
  }, [query.data, overrides, deletedIds]);

  const { ratingsByProperty, averageRating, totalReviews } = useMemo(() => {
    const ownedIds = new Set(properties.map((property) => property.id));
    const allReviews = query.data?.reviews ?? [];
    const totals = new Map<number, { sum: number; count: number }>();

    let globalSum = 0;
    let globalCount = 0;

    for (const review of allReviews) {
      if (!ownedIds.has(review.propertyId)) continue;

      globalSum += review.rating;
      globalCount += 1;

      const current = totals.get(review.propertyId) ?? { sum: 0, count: 0 };
      totals.set(review.propertyId, {
        sum: current.sum + review.rating,
        count: current.count + 1,
      });
    }

    const ratings = new Map<number, PropertyRating>();
    totals.forEach(({ sum, count }, propertyId) => {
      ratings.set(propertyId, { average: sum / count, count });
    });

    return {
      ratingsByProperty: ratings,
      averageRating: globalCount > 0 ? globalSum / globalCount : null,
      totalReviews: globalCount,
    };
  }, [properties, query.data]);

  const totalPages = Math.max(
    1,
    Math.ceil(properties.length / LANDLORD_PAGE_SIZE),
  );
  const currentPage = Math.min(page, totalPages);
  const firstIndex = (currentPage - 1) * LANDLORD_PAGE_SIZE;
  const pageProperties = properties.slice(
    firstIndex,
    firstIndex + LANDLORD_PAGE_SIZE,
  );

  function setPending(propertyId: number, active: boolean) {
    setPendingIds((current) => {
      const next = new Set(current);
      if (active) next.add(propertyId);
      else next.delete(propertyId);
      return next;
    });
  }

  async function handleToggleAvailability(property: Property) {
    if (pendingIds.has(property.id)) return;

    const nextAvailable = !property.available;
    setPending(property.id, true);

    try {
      const updated = await updateProperty(property.id, {
        available: nextAvailable,
      });

      setOverrides((current) => ({
        ...current,
        [updated.id]: updated,
      }));

      notify.success(
        updated.available
          ? `"${updated.name}" ahora está disponible.`
          : `"${updated.name}" fue marcada como no disponible.`,
      );
    } catch (error) {
      notify.error(
        getActionErrorMessage(
          error,
          "No se pudo actualizar la disponibilidad de la propiedad.",
        ),
      );
    } finally {
      setPending(property.id, false);
    }
  }

  async function handleDelete(property: Property) {
    if (pendingIds.has(property.id)) return;

    setPending(property.id, true);

    try {
      await deleteProperty(property.id);

      setDeletedIds((current) => {
        const next = new Set(current);
        next.add(property.id);
        return next;
      });

      notify.success(`"${property.name}" fue eliminada.`);
    } catch (error) {
      notify.error(
        getActionErrorMessage(error, "No se pudo eliminar la propiedad."),
      );
    } finally {
      setPending(property.id, false);
    }
  }

  function handleRetry() {
    setOverrides({});
    setDeletedIds(new Set());
    query.retry();
  }

  let body;

  if (query.status === "loading") {
    body = <Spinner message="Cargando tus propiedades..." />;
  } else if (query.status === "error" || !query.data) {
    body = (
      <EmptyState
        tone="error"
        title="No pudimos cargar tus propiedades"
        description={query.error ?? undefined}
        action={
          <Button variant="accent" size="sm" onClick={handleRetry}>
            Reintentar
          </Button>
        }
      />
    );
  } else {
    body = (
      <>
        <section
          className={styles.summaryGrid}
          aria-label="Resumen de tus propiedades"
        >
          <article className={cx(styles.summaryCard, styles.summaryProperties)}>
            <p className={styles.summaryValue}>{properties.length}</p>
            <p className={styles.summaryLabel}>Mis propiedades</p>
          </article>

          <article className={cx(styles.summaryCard, styles.summaryRating)}>
            <p className={styles.summaryValue}>
              {averageRating !== null
                ? formatAverageRating(averageRating)
                : "—"}
            </p>
            <p className={styles.summaryLabel}>Calificación promedio</p>
          </article>

          <article className={cx(styles.summaryCard, styles.summaryReviews)}>
            <p className={styles.summaryValue}>{totalReviews}</p>
            <p className={styles.summaryLabel}>Reseñas recibidas</p>
          </article>
        </section>

        <section
          className={styles.listSection}
          aria-labelledby="my-properties-title"
        >
          <div className={styles.sectionHeader}>
            <h2 id="my-properties-title" className={styles.sectionTitle}>
              Mis propiedades
            </h2>
            <div className={styles.divider} />
          </div>

          {properties.length === 0 ? (
            <EmptyState
              icon={<HomeIcon size={26} />}
              title="Aún no tienes propiedades publicadas"
              description="Publica tu primera vivienda para que los estudiantes puedan encontrarla y dejar reseñas."
              action={
                <ButtonLink href="/landlord/new" variant="accent" size="sm">
                  Publicar propiedad
                </ButtonLink>
              }
            />
          ) : (
            <>
              <ul className={styles.cardsList}>
                {pageProperties.map((property, index) => (
                  <li key={property.id}>
                    <LandlordPropertyCard
                      property={property}
                      index={firstIndex + index}
                      rating={ratingsByProperty.get(property.id) ?? null}
                      pending={pendingIds.has(property.id)}
                      onToggleAvailability={handleToggleAvailability}
                      onDelete={handleDelete}
                    />
                  </li>
                ))}
              </ul>

              <Pagination
                className={styles.pagination}
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setPage}
                label="Paginación de mis propiedades"
              />
            </>
          )}
        </section>
      </>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.panel}>
        <AppNavbar activeHref="/landlord" />

        <main className={styles.main}>
          <header className={styles.header}>
            <div className={styles.headerRow}>
              <h1 className={styles.title}>
                {firstName ? `Hola, ${firstName}` : "Mis propiedades"}
              </h1>

              <Link href="/landlord/new" className={styles.publishLink}>
                <span aria-hidden="true">+</span>
                <span>Publicar propiedad</span>
              </Link>
            </div>
            <div className={styles.divider} />
          </header>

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
