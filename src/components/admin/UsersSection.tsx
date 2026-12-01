"use client";

import { useMemo, useState } from "react";

import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ChevronRightIcon, SearchIcon } from "@/components/ui/icons";
import { Pagination } from "@/components/ui/Pagination";
import { normalizeText } from "@/lib/propertyFilters";
import { ApiError } from "@/services/api";
import {
  activateUser,
  deactivateUser,
  updateUserRole,
  type AdminUser,
  type RoleWithPermissions,
  type UserStatus,
} from "@/services/adminUsers";
import { notify } from "@/stores/useNotificationStore";
import { cx } from "@/utils/classNames";

import styles from "./UsersSection.module.css";

type RoleFilter = "all" | "student" | "landlord" | "admin";

const USERS_PAGE_SIZE = 6;

const ROLE_LABELS: Record<string, string> = {
  student: "Estudiante",
  landlord: "Arrendador",
  admin: "Administrador",
};

const ROLE_FILTERS: Array<{
  value: RoleFilter;
  label: string;
  className: string;
}> = [
  { value: "all", label: "Todos", className: styles.filterAll },
  { value: "student", label: "Estudiantes", className: styles.filterStudent },
  { value: "landlord", label: "Arrendadores", className: styles.filterLandlord },
  { value: "admin", label: "Administradores", className: styles.filterAdmin },
];

const AVATAR_TONES = [
  styles.avatarWine,
  styles.avatarGreen,
  styles.avatarPeach,
  styles.avatarSky,
  styles.avatarPink,
  styles.avatarRose,
];

export interface UsersSectionProps {
  users: AdminUser[];
  roles: RoleWithPermissions[];
  currentUserId: number | null;
  onUserUpdated: (user: AdminUser) => void;
  onUserStatusUpdated: (status: UserStatus) => void;
}

function getRoleLabel(roleName: string | undefined): string {
  if (!roleName) return "Sin rol";

  return (
    ROLE_LABELS[roleName] ??
    roleName.charAt(0).toUpperCase() + roleName.slice(1)
  );
}

function getRoleToneClass(roleName: string | undefined): string {
  if (roleName === "student") return styles.roleStudent;
  if (roleName === "landlord") return styles.roleLandlord;
  if (roleName === "admin") return styles.roleAdmin;

  return styles.roleDefault;
}

function getInitials(name: string): string {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "U"
  );
}

function getAvatarTone(user: AdminUser, index: number): string {
  if (user.role?.name === "admin") return styles.avatarWine;

  return AVATAR_TONES[(index + 1) % AVATAR_TONES.length];
}

function getActionErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError && error.message) {
    return error.message;
  }

  return fallback;
}

export function UsersSection({
  users,
  roles,
  currentUserId,
  onUserUpdated,
  onUserStatusUpdated,
}: UsersSectionProps) {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [page, setPage] = useState(1);
  const [pendingIds, setPendingIds] = useState<ReadonlySet<number>>(
    () => new Set(),
  );

  const filteredUsers = useMemo(() => {
    const terms = normalizeText(search).split(/\s+/).filter(Boolean);

    return users.filter((user) => {
      if (roleFilter !== "all" && user.role?.name !== roleFilter) {
        return false;
      }

      if (terms.length === 0) {
        return true;
      }

      const haystack = normalizeText(
        `${user.fullName} ${user.email} ${user.username}`,
      );

      return terms.every((term) => haystack.includes(term));
    });
  }, [users, search, roleFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredUsers.length / USERS_PAGE_SIZE),
  );
  const currentPage = Math.min(page, totalPages);
  const firstIndex = (currentPage - 1) * USERS_PAGE_SIZE;
  const pageUsers = filteredUsers.slice(
    firstIndex,
    firstIndex + USERS_PAGE_SIZE,
  );

  function setPending(userId: number, active: boolean) {
    setPendingIds((current) => {
      const next = new Set(current);

      if (active) {
        next.add(userId);
      } else {
        next.delete(userId);
      }

      return next;
    });
  }

  async function handleRoleChange(user: AdminUser, nextRoleId: number) {
    if (
      (currentUserId !== null && user.id === currentUserId) ||
      pendingIds.has(user.id) ||
      user.roleId === nextRoleId
    ) {
      return;
    }

    setPending(user.id, true);

    try {
      const updated = await updateUserRole(user.id, nextRoleId);
      onUserUpdated(updated);
      notify.success(
        `Rol de ${updated.fullName} actualizado a ${getRoleLabel(updated.role?.name)}.`,
      );
    } catch (error) {
      notify.error(
        getActionErrorMessage(
          error,
          "No se pudo cambiar el rol del usuario.",
        ),
      );
    } finally {
      setPending(user.id, false);
    }
  }

  async function handleToggleActive(user: AdminUser) {
    if (
      (currentUserId !== null && user.id === currentUserId) ||
      pendingIds.has(user.id)
    ) {
      return;
    }

    setPending(user.id, true);

    try {
      const updated = user.isActive
        ? await deactivateUser(user.id)
        : await activateUser(user.id);

      onUserStatusUpdated(updated);
      notify.success(
        updated.isActive
          ? `${user.fullName} fue activado.`
          : `${user.fullName} fue desactivado.`,
      );
    } catch (error) {
      notify.error(
        getActionErrorMessage(
          error,
          user.isActive
            ? "No se pudo desactivar el usuario."
            : "No se pudo activar el usuario.",
        ),
      );
    } finally {
      setPending(user.id, false);
    }
  }

  function handleClearFilters() {
    setSearch("");
    setRoleFilter("all");
    setPage(1);
  }

  const hasActiveFilters = search.trim() !== "" || roleFilter !== "all";

  return (
    <section className={styles.section} aria-labelledby="users-section-title">
      <div className={styles.sectionHeader}>
        <h2 id="users-section-title" className={styles.sectionTitle}>
          Usuarios y roles
        </h2>
        <div className={styles.divider} />
      </div>

      <div className={styles.controls}>
        <div className={styles.searchWrap}>
          <label htmlFor="admin-users-search" className={styles.srOnly}>
            Buscar usuarios por nombre o correo
          </label>
          <input
            id="admin-users-search"
            type="search"
            className={styles.searchInput}
            placeholder="Busca por nombre o correo"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            autoComplete="off"
          />
          <SearchIcon size={20} className={styles.searchIcon} />
        </div>

        <div
          className={styles.filters}
          role="group"
          aria-label="Filtrar usuarios por rol"
        >
          {ROLE_FILTERS.map((option) => {
            const active = roleFilter === option.value;

            return (
              <button
                key={option.value}
                type="button"
                className={cx(
                  styles.filterPill,
                  option.className,
                  active && styles.filterActive,
                )}
                aria-pressed={active}
                onClick={() => {
                  setRoleFilter(option.value);
                  setPage(1);
                }}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {filteredUsers.length === 0 ? (
        <EmptyState
          icon={<SearchIcon size={26} />}
          title={
            hasActiveFilters
              ? "No encontramos usuarios con esos criterios"
              : "No hay usuarios registrados"
          }
          description={
            hasActiveFilters
              ? "Prueba con otro nombre, correo o filtro de rol."
              : undefined
          }
          action={
            hasActiveFilters ? (
              <Button variant="accent" size="sm" onClick={handleClearFilters}>
                Limpiar filtros
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className={styles.tableCard}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Usuario</th>
                  <th scope="col">Correo</th>
                  <th scope="col">Rol</th>
                  <th scope="col">Estado</th>
                  <th scope="col">Acción</th>
                </tr>
              </thead>
              <tbody>
                {pageUsers.map((user, index) => {
                  const isSelf =
                    currentUserId !== null && user.id === currentUserId;
                  const isPending = pendingIds.has(user.id);
                  const roleName = user.role?.name;
                  const roleTone = getRoleToneClass(roleName);

                  return (
                    <tr key={user.id}>
                      <td>
                        <div className={styles.userCell}>
                          <span
                            className={cx(
                              styles.avatar,
                              getAvatarTone(user, firstIndex + index),
                            )}
                            aria-hidden="true"
                          >
                            {getInitials(user.fullName)}
                          </span>
                          <span className={styles.userName}>
                            {user.fullName}
                          </span>
                        </div>
                      </td>

                      <td>
                        <span className={styles.email}>{user.email}</span>
                      </td>

                      <td>
                        {isSelf || roles.length === 0 ? (
                          <span className={cx(styles.pill, roleTone)}>
                            {getRoleLabel(roleName)}
                          </span>
                        ) : (
                          <div className={styles.roleSelectWrap}>
                            <select
                              aria-label={`Rol de ${user.fullName}`}
                              className={cx(styles.roleSelect, roleTone)}
                              value={
                                user.roleId !== null ? String(user.roleId) : ""
                              }
                              disabled={isPending}
                              onChange={(event) => {
                                const nextId = Number(event.target.value);
                                if (Number.isInteger(nextId) && nextId > 0) {
                                  void handleRoleChange(user, nextId);
                                }
                              }}
                            >
                              {user.roleId === null ? (
                                <option value="">Sin rol</option>
                              ) : null}
                              {roles.map((role) => (
                                <option key={role.id} value={String(role.id)}>
                                  {getRoleLabel(role.name)}
                                </option>
                              ))}
                            </select>
                            <ChevronRightIcon
                              size={14}
                              className={cx(styles.selectChevron, roleTone)}
                            />
                          </div>
                        )}
                      </td>

                      <td>
                        <span
                          className={cx(
                            styles.pill,
                            user.isActive
                              ? styles.statusActive
                              : styles.statusInactive,
                          )}
                        >
                          {user.isActive ? "Activo" : "Inactivo"}
                        </span>
                      </td>

                      <td>
                        {isSelf ? (
                          <span className={styles.selfLabel}>Tu cuenta</span>
                        ) : (
                          <button
                            type="button"
                            className={cx(
                              styles.actionButton,
                              user.isActive
                                ? styles.actionDeactivate
                                : styles.actionActivate,
                            )}
                            disabled={isPending}
                            aria-busy={isPending}
                            onClick={() => void handleToggleActive(user)}
                          >
                            {isPending
                              ? "Guardando..."
                              : user.isActive
                                ? "Desactivar"
                                : "Activar"}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <Pagination
            className={styles.pagination}
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setPage}
            label="Paginación de usuarios"
          />
        </>
      )}
    </section>
  );
}
