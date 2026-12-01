"use client";

import { useState } from "react";
import type { FormEvent } from "react";

import Spinner from "@/components/Spinner";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { useAsync } from "@/hooks/useAsync";
import { normalizeText } from "@/lib/propertyFilters";
import {
  createAmenity,
  createPropertyType,
  deleteAmenity,
  deletePropertyType,
  getAmenities,
  getPropertyTypes,
  updateAmenity,
  updatePropertyType,
  type CatalogItem,
} from "@/services/adminCatalogs";
import { ApiError } from "@/services/api";
import { notify } from "@/stores/useNotificationStore";
import { cx } from "@/utils/classNames";

import styles from "./CatalogsSection.module.css";

interface CatalogCardConfig {
  idPrefix: string;
  cacheKey: string;
  title: string;
  placeholder: string;
  inputLabel: string;
  loadingMessage: string;
  errorTitle: string;
  emptyMessage: string;
  createdMessage: (name: string) => string;
  updatedMessage: (name: string) => string;
  deletedMessage: (name: string) => string;
  duplicateConflictFallback: string;
  inUseConflictFallback: string;
  deleteHint?: string;
  warnOnDuplicate?: boolean;
  loadItems: () => Promise<CatalogItem[]>;
  onCreate: (name: string) => Promise<CatalogItem>;
  onUpdate: (id: number, name: string) => Promise<CatalogItem>;
  onDelete: (id: number) => Promise<void>;
}

function PlusIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

function PencilIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M3 6h18" />
      <path d="M8 6V4h8v2" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
      <path d="M10 11v6M14 11v6" />
    </svg>
  );
}

function hasDuplicateName(
  items: CatalogItem[],
  candidate: string,
  excludeId?: number,
): boolean {
  const normalized = normalizeText(candidate.trim());

  if (!normalized) return false;

  return items.some(
    (item) =>
      item.id !== excludeId && normalizeText(item.name.trim()) === normalized,
  );
}

function getMutationErrorMessage(
  error: unknown,
  fallback: string,
  conflictFallback?: string,
): string {
  if (error instanceof ApiError) {
    if (error.status === 409) {
      return error.message || conflictFallback || fallback;
    }

    if (error.status === 403) {
      return "No tienes permiso para realizar esta acción.";
    }

    if (error.message) {
      return error.message;
    }
  }

  return fallback;
}

interface CatalogCardBodyProps {
  config: CatalogCardConfig;
  initialItems: CatalogItem[];
}

function CatalogCardBody({ config, initialItems }: CatalogCardBodyProps) {
  const [items, setItems] = useState<CatalogItem[]>(() => initialItems);

  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState("");

  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [deleteError, setDeleteError] = useState<{
    id: number;
    message: string;
  } | null>(null);

  const createDuplicateWarning = Boolean(
    config.warnOnDuplicate && hasDuplicateName(items, newName),
  );

  const editDuplicateWarning = Boolean(
    config.warnOnDuplicate &&
      editingId !== null &&
      hasDuplicateName(items, editName, editingId),
  );

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreateError("");

    const trimmed = newName.trim();
    if (!trimmed) {
      setCreateError("El nombre no puede estar vacío.");
      return;
    }

    setCreating(true);

    try {
      const created = await config.onCreate(trimmed);
      setItems((current) => [...current, created]);
      setNewName("");
      notify.success(config.createdMessage(created.name));
    } catch (error) {
      const message = getMutationErrorMessage(
        error,
        "No se pudo agregar el elemento.",
        config.duplicateConflictFallback,
      );
      setCreateError(message);
      notify.error(message);
    } finally {
      setCreating(false);
    }
  }

  function startEditing(item: CatalogItem) {
    setEditingId(item.id);
    setEditName(item.name);
    setEditError("");
    setConfirmDeleteId(null);
    setDeleteError(null);
  }

  function cancelEditing() {
    setEditingId(null);
    setEditName("");
    setEditError("");
  }

  async function handleSaveEdit(
    event: FormEvent<HTMLFormElement>,
    item: CatalogItem,
  ) {
    event.preventDefault();
    setEditError("");

    const trimmed = editName.trim();
    if (!trimmed) {
      setEditError("El nombre no puede estar vacío.");
      return;
    }

    if (trimmed === item.name) {
      cancelEditing();
      return;
    }

    setSavingEdit(true);

    try {
      const updated = await config.onUpdate(item.id, trimmed);
      setItems((current) =>
        current.map((entry) => (entry.id === item.id ? updated : entry)),
      );
      cancelEditing();
      notify.success(config.updatedMessage(updated.name));
    } catch (error) {
      const message = getMutationErrorMessage(
        error,
        "No se pudo actualizar el elemento.",
        config.duplicateConflictFallback,
      );
      setEditError(message);
      notify.error(message);
    } finally {
      setSavingEdit(false);
    }
  }

  function toggleDeleteConfirm(itemId: number) {
    setEditingId(null);
    setEditError("");
    setDeleteError(null);
    setConfirmDeleteId((current) => (current === itemId ? null : itemId));
  }

  async function handleConfirmDelete(item: CatalogItem) {
    setDeletingId(item.id);
    setDeleteError(null);

    try {
      await config.onDelete(item.id);
      setItems((current) => current.filter((entry) => entry.id !== item.id));
      setConfirmDeleteId(null);
      notify.success(config.deletedMessage(item.name));
    } catch (error) {
      const message = getMutationErrorMessage(
        error,
        "No se pudo eliminar el elemento.",
        config.inUseConflictFallback,
      );
      setDeleteError({ id: item.id, message });
      notify.error(message);
    } finally {
      setDeletingId(null);
    }
  }

  const createInputId = `${config.idPrefix}-create-input`;

  return (
    <>
      <div className={styles.createBlock}>
        <form className={styles.createForm} onSubmit={handleCreate} noValidate>
          <label htmlFor={createInputId} className={styles.srOnly}>
            {config.inputLabel}
          </label>
          <input
            id={createInputId}
            type="text"
            className={cx(styles.input, createError && styles.inputInvalid)}
            placeholder={config.placeholder}
            value={newName}
            disabled={creating}
            aria-invalid={Boolean(createError)}
            onChange={(event) => {
              setNewName(event.target.value);
              if (createError) setCreateError("");
            }}
          />
          <button
            type="submit"
            className={styles.addButton}
            disabled={creating}
            aria-busy={creating}
          >
            <PlusIcon />
            <span>{creating ? "Guardando..." : "Agregar"}</span>
          </button>
        </form>

        {createError ? (
          <p className={styles.errorMessage} role="alert">
            {createError}
          </p>
        ) : null}

        {createDuplicateWarning ? (
          <p className={styles.warningMessage} role="status">
            Ya existe un elemento con ese nombre en la lista.
          </p>
        ) : null}
      </div>

      <div className={styles.cardDivider} />

      {items.length === 0 ? (
        <p className={styles.emptyText}>{config.emptyMessage}</p>
      ) : (
        <ul className={styles.list}>
          {items.map((item) => {
            const isEditing = editingId === item.id;
            const isConfirmingDelete = confirmDeleteId === item.id;
            const isDeleting = deletingId === item.id;
            const rowDeleteError =
              deleteError?.id === item.id ? deleteError.message : null;
            const editInputId = `${config.idPrefix}-edit-${item.id}`;

            return (
              <li key={item.id} className={styles.item}>
                {isEditing ? (
                  <form
                    className={styles.editForm}
                    onSubmit={(event) => void handleSaveEdit(event, item)}
                    noValidate
                  >
                    <div className={styles.editRow}>
                      <label htmlFor={editInputId} className={styles.srOnly}>
                        Editar {item.name}
                      </label>
                      <input
                        id={editInputId}
                        type="text"
                        className={cx(
                          styles.input,
                          styles.inputCompact,
                          editError && styles.inputInvalid,
                        )}
                        value={editName}
                        disabled={savingEdit}
                        aria-invalid={Boolean(editError)}
                        autoFocus
                        onChange={(event) => {
                          setEditName(event.target.value);
                          if (editError) setEditError("");
                        }}
                        onKeyDown={(event) => {
                          if (event.key === "Escape" && !savingEdit) {
                            cancelEditing();
                          }
                        }}
                      />
                      <div className={styles.inlineButtons}>
                        <button
                          type="submit"
                          className={styles.saveButton}
                          disabled={savingEdit}
                          aria-busy={savingEdit}
                        >
                          {savingEdit ? "Guardando..." : "Guardar"}
                        </button>
                        <button
                          type="button"
                          className={styles.cancelButton}
                          disabled={savingEdit}
                          onClick={cancelEditing}
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>

                    {editError ? (
                      <p className={styles.errorMessage} role="alert">
                        {editError}
                      </p>
                    ) : null}

                    {editDuplicateWarning ? (
                      <p className={styles.warningMessage} role="status">
                        Ya existe otro elemento con ese nombre en la lista.
                      </p>
                    ) : null}
                  </form>
                ) : (
                  <div className={styles.itemRow}>
                    <span className={styles.itemName}>{item.name}</span>

                    <div className={styles.itemActions}>
                      <button
                        type="button"
                        className={cx(styles.iconButton, styles.editButton)}
                        aria-label={`Editar ${item.name}`}
                        title="Editar"
                        disabled={isDeleting}
                        onClick={() => startEditing(item)}
                      >
                        <PencilIcon />
                      </button>

                      <button
                        type="button"
                        className={cx(styles.iconButton, styles.deleteButton)}
                        aria-label={`Eliminar ${item.name}`}
                        title="Eliminar"
                        disabled={isDeleting}
                        onClick={() => toggleDeleteConfirm(item.id)}
                      >
                        <TrashIcon />
                      </button>
                    </div>
                  </div>
                )}

                {isConfirmingDelete ? (
                  <div className={styles.confirmBox} role="alert">
                    <p className={styles.confirmText}>
                      ¿Eliminar <strong>{item.name}</strong>?
                    </p>
                    {config.deleteHint ? (
                      <p className={styles.confirmHint}>{config.deleteHint}</p>
                    ) : null}
                    {rowDeleteError ? (
                      <p className={styles.errorMessage}>{rowDeleteError}</p>
                    ) : null}
                    <div className={styles.confirmActions}>
                      <button
                        type="button"
                        className={styles.confirmDeleteButton}
                        disabled={isDeleting}
                        aria-busy={isDeleting}
                        onClick={() => void handleConfirmDelete(item)}
                      >
                        {isDeleting ? "Eliminando..." : "Eliminar"}
                      </button>
                      <button
                        type="button"
                        className={styles.cancelButton}
                        disabled={isDeleting}
                        onClick={() => {
                          setConfirmDeleteId(null);
                          setDeleteError(null);
                        }}
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

function CatalogCard({ config }: { config: CatalogCardConfig }) {
  const query = useAsync(config.loadItems, config.cacheKey);

  return (
    <article
      className={styles.card}
      aria-labelledby={`${config.idPrefix}-title`}
    >
      <h3 id={`${config.idPrefix}-title`} className={styles.cardTitle}>
        {config.title}
      </h3>

      {query.status === "loading" ? (
        <Spinner message={config.loadingMessage} />
      ) : query.status === "error" || !query.data ? (
        <EmptyState
          tone="error"
          title={config.errorTitle}
          description={query.error ?? undefined}
          action={
            <Button variant="accent" size="sm" onClick={query.retry}>
              Reintentar
            </Button>
          }
        />
      ) : (
        <CatalogCardBody config={config} initialItems={query.data} />
      )}
    </article>
  );
}

const AMENITIES_CONFIG: CatalogCardConfig = {
  idPrefix: "catalog-amenities",
  cacheKey: "admin-catalog-amenities",
  title: "Amenidades",
  placeholder: "Nueva amenidad",
  inputLabel: "Nombre de nueva amenidad",
  loadingMessage: "Cargando amenidades...",
  errorTitle: "No pudimos cargar las amenidades",
  emptyMessage: "No hay amenidades registradas.",
  createdMessage: (name) => `Amenidad "${name}" creada correctamente.`,
  updatedMessage: (name) => `Amenidad actualizada a "${name}".`,
  deletedMessage: (name) => `Amenidad "${name}" eliminada.`,
  duplicateConflictFallback: "Ya existe una amenidad con ese nombre.",
  inUseConflictFallback: "No se pudo eliminar la amenidad seleccionada.",
  warnOnDuplicate: true,
  loadItems: getAmenities,
  onCreate: createAmenity,
  onUpdate: updateAmenity,
  onDelete: deleteAmenity,
};

const PROPERTY_TYPES_CONFIG: CatalogCardConfig = {
  idPrefix: "catalog-property-types",
  cacheKey: "admin-catalog-property-types",
  title: "Tipos de vivienda",
  placeholder: "Nuevo tipo",
  inputLabel: "Nombre de nuevo tipo de vivienda",
  loadingMessage: "Cargando tipos de vivienda...",
  errorTitle: "No pudimos cargar los tipos de vivienda",
  emptyMessage: "No hay tipos de vivienda registrados.",
  createdMessage: (name) => `Tipo de vivienda "${name}" creado correctamente.`,
  updatedMessage: (name) => `Tipo de vivienda actualizado a "${name}".`,
  deletedMessage: (name) => `Tipo de vivienda "${name}" eliminado.`,
  duplicateConflictFallback: "Ya existe un tipo de vivienda con ese nombre.",
  inUseConflictFallback:
    "No se puede eliminar este tipo porque está siendo utilizado por propiedades.",
  deleteHint:
    "Solo se puede eliminar si ninguna propiedad está usando este tipo.",
  loadItems: getPropertyTypes,
  onCreate: createPropertyType,
  onUpdate: updatePropertyType,
  onDelete: deletePropertyType,
};

export function CatalogsSection() {
  return (
    <section
      className={styles.section}
      aria-labelledby="catalogs-section-title"
    >
      <div className={styles.sectionHeader}>
        <h2 id="catalogs-section-title" className={styles.sectionTitle}>
          Catálogos
        </h2>
        <div className={styles.divider} />
      </div>

      <div className={styles.grid}>
        <CatalogCard config={AMENITIES_CONFIG} />
        <CatalogCard config={PROPERTY_TYPES_CONFIG} />
      </div>
    </section>
  );
}
