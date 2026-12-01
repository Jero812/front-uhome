"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import Spinner from "@/components/Spinner";
import { AppNavbar } from "@/components/layout/AppNavbar";
import { Button, ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Footer } from "@/components/ui/Footer";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  HomeIcon,
} from "@/components/ui/icons";
import { footer } from "@/content/landing";
import { useAsync } from "@/hooks/useAsync";
import { ApiError } from "@/services/api";
import {
  createProperty,
  createVibeAnalysis,
  getAmenities,
  setPropertyAmenities,
  updateProperty,
  updateVibeAnalysis,
  type CreatePropertyBody,
  type VibeScores,
} from "@/services/landlordProperties";
import {
  getPropertyById,
  getPropertyTypes,
  getPropertyVibe,
  type Property,
  type PropertyAmenity,
  type PropertyType,
  type VibeAnalysis,
} from "@/services/properties";
import { notify } from "@/stores/useNotificationStore";
import { useSessionStore } from "@/stores/useSessionStore";
import { cx } from "@/utils/classNames";

import styles from "./PropertyForm.module.css";

export interface PropertyFormProps {
  mode: "create" | "edit";
  propertyId?: number;
}

interface LoadedFormData {
  property: Property | null;
  vibe: VibeAnalysis | null;
  propertyTypes: PropertyType[];
  amenities: PropertyAmenity[];
  notFound: boolean;
}

type VibeKey = keyof VibeScores;

interface FormValues {
  name: string;
  description: string;
  address: string;
  price: string;
  distanceToCampus: string;
  propertyTypeId: string;
  available: boolean;
  latitude: string;
  longitude: string;
  characteristics: string;
  contractConditions: string;
  amenityIds: number[];
  vibe: Record<VibeKey, number | null>;
}

type FieldErrorKey =
  | "name"
  | "description"
  | "address"
  | "price"
  | "distanceToCampus"
  | "propertyTypeId"
  | "latitude"
  | "longitude"
  | "vibe";

type FormErrors = Partial<Record<FieldErrorKey, string>>;

const VIBE_FIELDS: Array<{ key: VibeKey; label: string }> = [
  { key: "studentDensity", label: "Ambiente estudiantil" },
  { key: "nightlife", label: "Vida nocturna" },
  { key: "studySpots", label: "Lugares para estudiar" },
  { key: "quietness", label: "Tranquilidad" },
  { key: "essentialSpots", label: "Servicios esenciales" },
];

const SCORE_VALUES = [1, 2, 3, 4, 5] as const;

const EMPTY_VIBE: Record<VibeKey, number | null> = {
  studentDensity: null,
  nightlife: null,
  studySpots: null,
  quietness: null,
  essentialSpots: null,
};

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

async function loadFormData(
  mode: "create" | "edit",
  propertyId?: number,
): Promise<LoadedFormData> {
  if (mode === "edit" && propertyId !== undefined) {
    let property: Property;

    try {
      property = await getPropertyById(propertyId);
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        return {
          property: null,
          vibe: null,
          propertyTypes: [],
          amenities: [],
          notFound: true,
        };
      }

      throw error;
    }

    const [propertyTypes, amenities, vibe] = await Promise.all([
      getPropertyTypes(),
      getAmenities(),
      getPropertyVibe(propertyId).catch(() => null),
    ]);

    return {
      property,
      vibe,
      propertyTypes,
      amenities,
      notFound: false,
    };
  }

  const [propertyTypes, amenities] = await Promise.all([
    getPropertyTypes(),
    getAmenities(),
  ]);

  return {
    property: null,
    vibe: null,
    propertyTypes,
    amenities,
    notFound: false,
  };
}

function buildInitialValues(
  property: Property | null,
  vibe: VibeAnalysis | null,
  propertyTypes: PropertyType[],
): FormValues {
  if (!property) {
    return {
      name: "",
      description: "",
      address: "",
      price: "",
      distanceToCampus: "",
      propertyTypeId: propertyTypes[0] ? String(propertyTypes[0].id) : "",
      available: true,
      latitude: "",
      longitude: "",
      characteristics: "",
      contractConditions: "",
      amenityIds: [],
      vibe: { ...EMPTY_VIBE },
    };
  }

  return {
    name: property.name,
    description: property.description,
    address: property.address,
    price: String(property.price),
    distanceToCampus: String(property.distanceToCampus),
    propertyTypeId: String(property.propertyTypeId),
    available: property.available,
    latitude: property.latitude !== null ? String(property.latitude) : "",
    longitude: property.longitude !== null ? String(property.longitude) : "",
    characteristics: (property.characteristics ?? []).join(", "),
    contractConditions: property.contractConditions ?? "",
    amenityIds: (property.amenities ?? []).map((amenity) => amenity.id),
    vibe: vibe
      ? {
          studentDensity: vibe.studentDensity,
          nightlife: vibe.nightlife,
          studySpots: vibe.studySpots,
          quietness: vibe.quietness,
          essentialSpots: vibe.essentialSpots,
        }
      : { ...EMPTY_VIBE },
  };
}

function parseWholeNumber(text: string): number | null {
  const digits = text.trim().replace(/[.\s]/g, "");

  if (!/^\d+$/.test(digits)) {
    return null;
  }

  return Number(digits);
}

function parseCoordinate(text: string): number | null | "invalid" {
  const cleaned = text.trim().replace(",", ".");

  if (cleaned === "") {
    return null;
  }

  const parsed = Number(cleaned);

  return Number.isFinite(parsed) ? parsed : "invalid";
}

function validateForm(values: FormValues): {
  errors: FormErrors;
  propertyBody: CreatePropertyBody | null;
  vibeScores: VibeScores | null;
} {
  const errors: FormErrors = {};

  const name = values.name.trim();
  if (!name) {
    errors.name = "Escribe el nombre de la propiedad.";
  }

  const description = values.description.trim();
  if (!description) {
    errors.description = "Escribe una descripción de la vivienda.";
  }

  const address = values.address.trim();
  if (!address) {
    errors.address = "Escribe la dirección de la propiedad.";
  }

  const price = parseWholeNumber(values.price);
  if (price === null || !Number.isInteger(price) || price < 1) {
    errors.price = "El precio debe ser un número entero mayor o igual a 1.";
  }

  const distanceToCampus = parseWholeNumber(values.distanceToCampus);
  if (
    distanceToCampus === null ||
    !Number.isInteger(distanceToCampus) ||
    distanceToCampus < 0
  ) {
    errors.distanceToCampus =
      "La distancia debe ser un número entero de 0 o más metros.";
  }

  const propertyTypeId = Number(values.propertyTypeId);
  if (!Number.isInteger(propertyTypeId) || propertyTypeId < 1) {
    errors.propertyTypeId = "Selecciona un tipo de vivienda.";
  }

  const latitude = parseCoordinate(values.latitude);
  if (
    latitude === "invalid" ||
    (latitude !== null && (latitude < -90 || latitude > 90))
  ) {
    errors.latitude = "La latitud debe ser un número entre -90 y 90.";
  }

  const longitude = parseCoordinate(values.longitude);
  if (
    longitude === "invalid" ||
    (longitude !== null && (longitude < -180 || longitude > 180))
  ) {
    errors.longitude = "La longitud debe ser un número entre -180 y 180.";
  }

  const selectedVibeValues = VIBE_FIELDS.map((item) => values.vibe[item.key]);
  const hasAnyVibe = selectedVibeValues.some((value) => value !== null);
  const hasAllVibe = selectedVibeValues.every(
    (value) => value !== null && Number.isInteger(value) && value >= 1 && value <= 5,
  );

  if (hasAnyVibe && !hasAllVibe) {
    errors.vibe =
      "Completa los 5 indicadores del analizador de ambiente (1 a 5) o déjalos sin seleccionar.";
  }

  if (
    Object.keys(errors).length > 0 ||
    price === null ||
    distanceToCampus === null ||
    latitude === "invalid" ||
    longitude === "invalid"
  ) {
    return { errors, propertyBody: null, vibeScores: null };
  }

  const characteristicsList = values.characteristics
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  const contractConditions = values.contractConditions.trim();

  const propertyBody: CreatePropertyBody = {
    name,
    description,
    address,
    price,
    propertyTypeId,
    distanceToCampus,
    available: values.available,
    latitude,
    longitude,
    characteristics:
      characteristicsList.length > 0 ? characteristicsList : null,
    contractConditions: contractConditions || null,
  };

  const vibeScores: VibeScores | null =
    hasAnyVibe && hasAllVibe
      ? {
          studentDensity: values.vibe.studentDensity as number,
          nightlife: values.vibe.nightlife as number,
          studySpots: values.vibe.studySpots as number,
          quietness: values.vibe.quietness as number,
          essentialSpots: values.vibe.essentialSpots as number,
        }
      : null;

  return { errors, propertyBody, vibeScores };
}

interface PropertyFormContentProps {
  mode: "create" | "edit";
  property: Property | null;
  existingVibe: VibeAnalysis | null;
  propertyTypes: PropertyType[];
  amenities: PropertyAmenity[];
}

function PropertyFormContent({
  mode,
  property,
  existingVibe,
  propertyTypes,
  amenities,
}: PropertyFormContentProps) {
  const router = useRouter();
  const [values, setValues] = useState<FormValues>(() =>
    buildInitialValues(property, existingVibe, propertyTypes),
  );
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState("");
  const [saving, setSaving] = useState(false);

  const hasAnyVibe = VIBE_FIELDS.some((item) => values.vibe[item.key] !== null);

  function clearFieldError(field: FieldErrorKey) {
    setErrors((current) => ({ ...current, [field]: undefined }));
    setSubmitError("");
  }

  function toggleAmenity(amenityId: number) {
    setValues((current) => {
      const exists = current.amenityIds.includes(amenityId);
      const amenityIds = exists
        ? current.amenityIds.filter((id) => id !== amenityId)
        : [...current.amenityIds, amenityId];

      return { ...current, amenityIds };
    });
  }

  function selectVibeScore(field: VibeKey, score: number) {
    setValues((current) => ({
      ...current,
      vibe: {
        ...current.vibe,
        [field]: score,
      },
    }));
    clearFieldError("vibe");
  }

  function handleClearVibe() {
    setValues((current) => ({
      ...current,
      vibe: { ...EMPTY_VIBE },
    }));
    clearFieldError("vibe");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError("");

    const validation = validateForm(values);
    setErrors(validation.errors);

    if (!validation.propertyBody) {
      setSubmitError("Revisa los campos marcados antes de guardar.");
      return;
    }

    setSaving(true);

    try {
      if (mode === "create") {
        // Paso 1: crear la propiedad (el dueño sale del token JWT en el backend).
        const created = await createProperty(validation.propertyBody);

        // Pasos 2 y 3: amenidades y analizador de ambiente.
        // Si alguno falla, redirigimos a Editar para no duplicar la propiedad.
        try {
          if (values.amenityIds.length > 0) {
            await setPropertyAmenities(created.id, values.amenityIds);
          }

          if (validation.vibeScores !== null) {
            await createVibeAnalysis({
              propertyId: created.id,
              ...validation.vibeScores,
            });
          }
        } catch {
          notify.error(
            "La propiedad se creó, pero no se pudieron guardar todos los detalles. Continúa desde Editar para completarlos.",
          );
          router.replace(`/landlord/${created.id}/edit`);
          return;
        }

        notify.success("Propiedad publicada correctamente.");
        router.push("/landlord");
        return;
      }

      if (!property) {
        return;
      }

      await updateProperty(property.id, validation.propertyBody);
      await setPropertyAmenities(property.id, values.amenityIds);

      if (validation.vibeScores !== null) {
        if (existingVibe) {
          await updateVibeAnalysis(existingVibe.id, validation.vibeScores);
        } else {
          await createVibeAnalysis({
            propertyId: property.id,
            ...validation.vibeScores,
          });
        }
      }

      notify.success("Propiedad actualizada correctamente.");
      router.push("/landlord");
    } catch (error) {
      let message = "No pudimos guardar la propiedad. Inténtalo de nuevo.";

      if (error instanceof ApiError) {
        if (error.status === 403) {
          message = "No tienes permiso para modificar esta propiedad.";
        } else if (error.status === 404) {
          message = error.message || "La propiedad o el tipo seleccionado no existe.";
        } else if (error.message) {
          message = error.message;
        }
      }

      setSubmitError(message);
      notify.error(message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className={styles.formCard} onSubmit={handleSubmit} noValidate>
      <div className={styles.columns}>
        <div className={styles.column}>
          <h2 className={styles.columnTitle}>Información</h2>

          <div className={styles.field}>
            <label htmlFor="property-name" className={styles.label}>
              Nombre
            </label>
            <input
              id="property-name"
              type="text"
              className={cx(styles.input, errors.name && styles.fieldInvalid)}
              placeholder="Ej. Casa Compartida Teusaquillo"
              value={values.name}
              disabled={saving}
              aria-invalid={Boolean(errors.name)}
              onChange={(event) => {
                setValues((current) => ({
                  ...current,
                  name: event.target.value,
                }));
                clearFieldError("name");
              }}
            />
            {errors.name ? (
              <p className={styles.fieldError} role="alert">
                {errors.name}
              </p>
            ) : null}
          </div>

          <div className={styles.field}>
            <label htmlFor="property-description" className={styles.label}>
              Descripción
            </label>
            <textarea
              id="property-description"
              className={cx(
                styles.textarea,
                errors.description && styles.fieldInvalid,
              )}
              placeholder="Describe la vivienda, espacios y ventajas cercanas al campus"
              value={values.description}
              disabled={saving}
              aria-invalid={Boolean(errors.description)}
              onChange={(event) => {
                setValues((current) => ({
                  ...current,
                  description: event.target.value,
                }));
                clearFieldError("description");
              }}
            />
            {errors.description ? (
              <p className={styles.fieldError} role="alert">
                {errors.description}
              </p>
            ) : null}
          </div>

          <div className={styles.field}>
            <label htmlFor="property-address" className={styles.label}>
              Dirección
            </label>
            <input
              id="property-address"
              type="text"
              className={cx(
                styles.input,
                errors.address && styles.fieldInvalid,
              )}
              placeholder="Ej. Calle 34 #19-45"
              value={values.address}
              disabled={saving}
              aria-invalid={Boolean(errors.address)}
              onChange={(event) => {
                setValues((current) => ({
                  ...current,
                  address: event.target.value,
                }));
                clearFieldError("address");
              }}
            />
            {errors.address ? (
              <p className={styles.fieldError} role="alert">
                {errors.address}
              </p>
            ) : null}
          </div>

          <div className={styles.twoCol}>
            <div className={styles.field}>
              <label htmlFor="property-price" className={styles.label}>
                Precio al mes (COP)
              </label>
              <input
                id="property-price"
                type="text"
                inputMode="numeric"
                className={cx(
                  styles.input,
                  errors.price && styles.fieldInvalid,
                )}
                placeholder="Ej. 1800000"
                value={values.price}
                disabled={saving}
                aria-invalid={Boolean(errors.price)}
                onChange={(event) => {
                  setValues((current) => ({
                    ...current,
                    price: event.target.value,
                  }));
                  clearFieldError("price");
                }}
              />
              {errors.price ? (
                <p className={styles.fieldError} role="alert">
                  {errors.price}
                </p>
              ) : null}
            </div>

            <div className={styles.field}>
              <label htmlFor="property-distance" className={styles.label}>
                Distancia al campus (metros)
              </label>
              <input
                id="property-distance"
                type="text"
                inputMode="numeric"
                className={cx(
                  styles.input,
                  errors.distanceToCampus && styles.fieldInvalid,
                )}
                placeholder="Ej. 1500"
                value={values.distanceToCampus}
                disabled={saving}
                aria-invalid={Boolean(errors.distanceToCampus)}
                onChange={(event) => {
                  setValues((current) => ({
                    ...current,
                    distanceToCampus: event.target.value,
                  }));
                  clearFieldError("distanceToCampus");
                }}
              />
              {errors.distanceToCampus ? (
                <p className={styles.fieldError} role="alert">
                  {errors.distanceToCampus}
                </p>
              ) : null}
            </div>
          </div>

          <div className={styles.twoCol}>
            <div className={styles.field}>
              <label htmlFor="property-type" className={styles.label}>
                Tipo de vivienda
              </label>
              <div className={styles.selectWrap}>
                <select
                  id="property-type"
                  className={cx(
                    styles.select,
                    errors.propertyTypeId && styles.fieldInvalid,
                  )}
                  value={values.propertyTypeId}
                  disabled={saving || propertyTypes.length === 0}
                  aria-invalid={Boolean(errors.propertyTypeId)}
                  onChange={(event) => {
                    setValues((current) => ({
                      ...current,
                      propertyTypeId: event.target.value,
                    }));
                    clearFieldError("propertyTypeId");
                  }}
                >
                  {propertyTypes.length === 0 ? (
                    <option value="">Sin tipos disponibles</option>
                  ) : null}
                  {propertyTypes.map((type) => (
                    <option key={type.id} value={String(type.id)}>
                      {capitalize(type.name)}
                    </option>
                  ))}
                </select>
                <ChevronRightIcon size={16} className={styles.selectChevron} />
              </div>
              {errors.propertyTypeId ? (
                <p className={styles.fieldError} role="alert">
                  {errors.propertyTypeId}
                </p>
              ) : null}
            </div>

            <div className={styles.field}>
              <label htmlFor="property-available" className={styles.label}>
                Disponibilidad
              </label>
              <div className={styles.selectWrap}>
                <select
                  id="property-available"
                  className={styles.select}
                  value={values.available ? "true" : "false"}
                  disabled={saving}
                  onChange={(event) =>
                    setValues((current) => ({
                      ...current,
                      available: event.target.value === "true",
                    }))
                  }
                >
                  <option value="true">Disponible</option>
                  <option value="false">No disponible</option>
                </select>
                <ChevronRightIcon size={16} className={styles.selectChevron} />
              </div>
            </div>
          </div>

          <div className={styles.twoCol}>
            <div className={styles.field}>
              <label htmlFor="property-latitude" className={styles.label}>
                Latitud (opcional)
              </label>
              <input
                id="property-latitude"
                type="text"
                inputMode="decimal"
                className={cx(
                  styles.input,
                  errors.latitude && styles.fieldInvalid,
                )}
                placeholder="Ej. 4.6310"
                value={values.latitude}
                disabled={saving}
                aria-invalid={Boolean(errors.latitude)}
                onChange={(event) => {
                  setValues((current) => ({
                    ...current,
                    latitude: event.target.value,
                  }));
                  clearFieldError("latitude");
                }}
              />
              {errors.latitude ? (
                <p className={styles.fieldError} role="alert">
                  {errors.latitude}
                </p>
              ) : null}
            </div>

            <div className={styles.field}>
              <label htmlFor="property-longitude" className={styles.label}>
                Longitud (opcional)
              </label>
              <input
                id="property-longitude"
                type="text"
                inputMode="decimal"
                className={cx(
                  styles.input,
                  errors.longitude && styles.fieldInvalid,
                )}
                placeholder="Ej. -74.0750"
                value={values.longitude}
                disabled={saving}
                aria-invalid={Boolean(errors.longitude)}
                onChange={(event) => {
                  setValues((current) => ({
                    ...current,
                    longitude: event.target.value,
                  }));
                  clearFieldError("longitude");
                }}
              />
              {errors.longitude ? (
                <p className={styles.fieldError} role="alert">
                  {errors.longitude}
                </p>
              ) : null}
            </div>
          </div>

          <p className={styles.hint}>
            Dirección y coordenadas de demostración, no verificadas.
          </p>
        </div>

        <div className={styles.column}>
          <h2 className={styles.columnTitle}>Detalles</h2>

          <div className={styles.field}>
            <label htmlFor="property-characteristics" className={styles.label}>
              Características (separadas por coma)
            </label>
            <input
              id="property-characteristics"
              type="text"
              className={styles.input}
              placeholder="Ej. Patio, Sala compartida, Cocina equipada"
              value={values.characteristics}
              disabled={saving}
              onChange={(event) =>
                setValues((current) => ({
                  ...current,
                  characteristics: event.target.value,
                }))
              }
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="property-contract" className={styles.label}>
              Condiciones del contrato
            </label>
            <textarea
              id="property-contract"
              className={styles.textarea}
              placeholder="Duración mínima, depósito, servicios incluidos y reglas de convivencia"
              value={values.contractConditions}
              disabled={saving}
              onChange={(event) =>
                setValues((current) => ({
                  ...current,
                  contractConditions: event.target.value,
                }))
              }
            />
          </div>

          <div className={styles.field}>
            <span className={cx(styles.label, styles.labelBlue)}>
              Amenidades
            </span>
            {amenities.length > 0 ? (
              <div
                className={styles.amenitiesList}
                role="group"
                aria-label="Seleccionar amenidades"
              >
                {amenities.map((amenity) => {
                  const selected = values.amenityIds.includes(amenity.id);

                  return (
                    <button
                      key={amenity.id}
                      type="button"
                      className={cx(
                        styles.amenityChip,
                        selected && styles.amenitySelected,
                      )}
                      aria-pressed={selected}
                      disabled={saving}
                      onClick={() => toggleAmenity(amenity.id)}
                    >
                      {amenity.name}
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className={styles.hint}>No hay amenidades disponibles.</p>
            )}
          </div>

          <div className={styles.field}>
            <div className={styles.vibeHeaderRow}>
              <span className={styles.label}>
                Analizador de ambiente (1 a 5)
              </span>
              {hasAnyVibe && !existingVibe ? (
                <button
                  type="button"
                  className={styles.clearVibe}
                  disabled={saving}
                  onClick={handleClearVibe}
                >
                  Limpiar selección
                </button>
              ) : null}
            </div>

            <div className={styles.vibeList}>
              {VIBE_FIELDS.map((field) => {
                const currentScore = values.vibe[field.key];

                return (
                  <div key={field.key} className={styles.vibeRow}>
                    <span className={styles.vibeLabel}>{field.label}</span>
                    <div
                      className={styles.vibeScale}
                      role="group"
                      aria-label={field.label}
                    >
                      {SCORE_VALUES.map((score) => {
                        const selected = currentScore === score;

                        return (
                          <button
                            key={score}
                            type="button"
                            className={cx(
                              styles.scoreButton,
                              selected && styles.scoreSelected,
                            )}
                            aria-pressed={selected}
                            aria-label={`${field.label}: ${score} de 5`}
                            disabled={saving}
                            onClick={() => selectVibeScore(field.key, score)}
                          >
                            {score}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {errors.vibe ? (
              <p className={styles.fieldError} role="alert">
                {errors.vibe}
              </p>
            ) : (
              <p className={styles.hint}>
                Opcional: si deseas registrarlo, selecciona un puntaje del 1 al
                5 en los cinco indicadores.
              </p>
            )}
          </div>
        </div>
      </div>

      {submitError ? (
        <p className={styles.submitError} role="alert">
          {submitError}
        </p>
      ) : null}

      <div className={styles.actions}>
        <Link href="/landlord" className={styles.cancelLink}>
          Cancelar
        </Link>

        <Button
          type="submit"
          variant="primary"
          size="md"
          loading={saving}
          className={styles.saveButton}
        >
          {saving ? "Guardando..." : "Guardar"}
        </Button>
      </div>
    </form>
  );
}

export function PropertyForm({ mode, propertyId }: PropertyFormProps) {
  const user = useSessionStore((state) => state.user);
  const role = useSessionStore((state) => state.role);

  const query = useAsync(
    () => loadFormData(mode, propertyId),
    `landlord-form:${mode}:${propertyId ?? "new"}`,
  );

  const pageTitle =
    mode === "edit" ? "Editar propiedad" : "Publicar propiedad";

  let content;

  if (query.status === "loading") {
    content = (
      <Spinner
        message={
          mode === "edit"
            ? "Cargando datos de la propiedad..."
            : "Cargando formulario..."
        }
      />
    );
  } else if (query.status === "error" || !query.data) {
    content = (
      <EmptyState
        tone="error"
        title="No pudimos cargar el formulario"
        description={query.error ?? undefined}
        action={
          <Button variant="accent" size="sm" onClick={query.retry}>
            Reintentar
          </Button>
        }
      />
    );
  } else if (mode === "edit" && (query.data.notFound || !query.data.property)) {
    content = (
      <EmptyState
        icon={<HomeIcon size={26} />}
        title="Propiedad no encontrada"
        description="La vivienda que intentas editar no existe o fue eliminada."
        action={
          <ButtonLink href="/landlord" variant="accent" size="sm">
            Volver a mis propiedades
          </ButtonLink>
        }
      />
    );
  } else if (
    mode === "edit" &&
    query.data.property &&
    role === "landlord" &&
    user !== null &&
    query.data.property.ownerId !== undefined &&
    query.data.property.ownerId !== Number(user.id)
  ) {
    content = (
      <EmptyState
        tone="error"
        title="No tienes permiso para editar esta propiedad"
        description="Solo puedes editar las propiedades que fueron publicadas con tu cuenta."
        action={
          <ButtonLink href="/landlord" variant="accent" size="sm">
            Volver a mis propiedades
          </ButtonLink>
        }
      />
    );
  } else {
    content = (
      <PropertyFormContent
        key={query.data.property?.id ?? "new"}
        mode={mode}
        property={query.data.property}
        existingVibe={query.data.vibe}
        propertyTypes={query.data.propertyTypes}
        amenities={query.data.amenities}
      />
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.panel}>
        <AppNavbar activeHref="/landlord" />

        <main className={styles.main}>
          <Link href="/landlord" className={styles.backLink}>
            <span className={styles.backCircle} aria-hidden="true">
              <ChevronLeftIcon size={24} />
            </span>
            <span className={styles.backLabel}>Volver a mis propiedades</span>
          </Link>

          <header className={styles.header}>
            <h1 className={styles.title}>{pageTitle}</h1>
            <div className={styles.divider} />
          </header>

          {content}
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
