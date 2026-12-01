"use client";

import { useMemo, useState } from "react";

import Spinner from "@/components/Spinner";
import { AppNavbar } from "@/components/layout/AppNavbar";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Footer } from "@/components/ui/Footer";
import { CheckIcon } from "@/components/ui/icons";
import { footer } from "@/content/landing";
import { useAsync } from "@/hooks/useAsync";
import {
  getRoles,
  getUsers,
  type AdminUser,
  type RoleWithPermissions,
  type UserStatus,
} from "@/services/adminUsers";
import { useSessionStore } from "@/stores/useSessionStore";
import { cx } from "@/utils/classNames";

import { UsersSection } from "./UsersSection";
import styles from "./AdminDashboardView.module.css";

interface AdminDashboardData {
  users: AdminUser[];
  roles: RoleWithPermissions[];
}

const ROLE_ORDER: Record<string, number> = {
  student: 0,
  landlord: 1,
  admin: 2,
};

const ROLE_TITLES: Record<string, string> = {
  student: "Estudiante",
  landlord: "Arrendador",
  admin: "Administrador",
};

async function loadAdminDashboard(): Promise<AdminDashboardData> {
  const [users, roles] = await Promise.all([getUsers(), getRoles()]);

  return { users, roles };
}

function getRoleCardClass(roleName: string): string {
  if (roleName === "student") return styles.roleCardStudent;
  if (roleName === "landlord") return styles.roleCardLandlord;
  if (roleName === "admin") return styles.roleCardAdmin;

  return styles.roleCardDefault;
}

function getRoleTitle(roleName: string): string {
  return (
    ROLE_TITLES[roleName] ??
    roleName.charAt(0).toUpperCase() + roleName.slice(1)
  );
}

export function AdminDashboardView() {
  const currentUser = useSessionStore((state) => state.user);
  const currentUserId =
    currentUser !== null && !Number.isNaN(Number(currentUser.id))
      ? Number(currentUser.id)
      : null;

  const query = useAsync(loadAdminDashboard, "admin-dashboard");
  const [userOverrides, setUserOverrides] = useState<
    Record<number, AdminUser>
  >({});

  const users = useMemo(() => {
    const baseUsers = query.data?.users ?? [];

    return baseUsers.map((user) => userOverrides[user.id] ?? user);
  }, [query.data, userOverrides]);

  const orderedRoles = useMemo(() => {
    const roles = query.data?.roles ?? [];

    return [...roles].sort((a, b) => {
      const orderA = ROLE_ORDER[a.name] ?? 99;
      const orderB = ROLE_ORDER[b.name] ?? 99;

      if (orderA !== orderB) return orderA - orderB;

      return a.id - b.id;
    });
  }, [query.data]);

  const counts = useMemo(() => {
    let students = 0;
    let landlords = 0;
    let admins = 0;

    for (const user of users) {
      if (user.role?.name === "student") students += 1;
      else if (user.role?.name === "landlord") landlords += 1;
      else if (user.role?.name === "admin") admins += 1;
    }

    return { students, landlords, admins };
  }, [users]);

  function handleUserUpdated(updated: AdminUser) {
    setUserOverrides((current) => ({
      ...current,
      [updated.id]: updated,
    }));
  }

  function handleUserStatusUpdated(updated: UserStatus) {
    setUserOverrides((current) => {
      const base =
        current[updated.id] ??
        query.data?.users.find((user) => user.id === updated.id);

      if (!base) return current;

      return {
        ...current,
        [updated.id]: {
          ...base,
          isActive: updated.isActive,
        },
      };
    });
  }

  function handleRetry() {
    setUserOverrides({});
    query.retry();
  }

  let body;

  if (query.status === "loading") {
    body = <Spinner message="Cargando panel de administración..." />;
  } else if (query.status === "error" || !query.data) {
    body = (
      <EmptyState
        tone="error"
        title="No pudimos cargar el panel de administración"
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
          aria-label="Resumen de usuarios por rol"
        >
          <article className={cx(styles.summaryCard, styles.summaryStudent)}>
            <p className={styles.summaryValue}>{counts.students}</p>
            <p className={styles.summaryLabel}>Estudiantes</p>
          </article>

          <article className={cx(styles.summaryCard, styles.summaryLandlord)}>
            <p className={styles.summaryValue}>{counts.landlords}</p>
            <p className={styles.summaryLabel}>Arrendadores</p>
          </article>

          <article className={cx(styles.summaryCard, styles.summaryAdmin)}>
            <p className={styles.summaryValue}>{counts.admins}</p>
            <p className={styles.summaryLabel}>Administradores</p>
          </article>
        </section>

        <UsersSection
          users={users}
          roles={orderedRoles}
          currentUserId={currentUserId}
          onUserUpdated={handleUserUpdated}
          onUserStatusUpdated={handleUserStatusUpdated}
        />

        {/* Integración posterior del módulo de catálogos: <CatalogsSection /> */}

        <section
          className={styles.rolesSection}
          aria-labelledby="roles-permissions-title"
        >
          <div className={styles.rolesHeader}>
            <div className={styles.rolesHeadingRow}>
              <h2 id="roles-permissions-title" className={styles.sectionTitle}>
                Permisos por rol
              </h2>
              <p className={styles.readOnlyTag}>Solo lectura</p>
            </div>
            <div className={styles.divider} />
          </div>

          {orderedRoles.length === 0 ? (
            <EmptyState
              title="No hay roles registrados"
              description="No se recibieron roles desde el servidor."
            />
          ) : (
            <div className={styles.rolesGrid}>
              {orderedRoles.map((role) => (
                <article
                  key={role.id}
                  className={cx(styles.roleCard, getRoleCardClass(role.name))}
                >
                  <h3 className={styles.roleCardTitle}>
                    {getRoleTitle(role.name)}
                  </h3>

                  <div className={styles.roleCardBody}>
                    {role.permissions.length > 0 ? (
                      <ul className={styles.permissionsList}>
                        {role.permissions.map((permission) => (
                          <li
                            key={permission.id}
                            className={styles.permissionItem}
                          >
                            <span
                              className={styles.permissionCheck}
                              aria-hidden="true"
                            >
                              <CheckIcon size={14} />
                            </span>
                            <span>
                              {permission.description || permission.name}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className={styles.emptyPermissions}>
                        Sin permisos registrados.
                      </p>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.panel}>
        <AppNavbar activeHref="/admin" />

        <main className={styles.main}>
          <header className={styles.header}>
            <h1 className={styles.title}>Panel de administración</h1>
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
