"use client";

import { useEffect } from "react";
import type { ReactNode } from "react";
import { useRouter } from "next/navigation";

import { getHomeForRole } from "@/lib/roleRoutes";
import { notify } from "@/stores/useNotificationStore";
import { useSessionStore, type RoleName } from "@/stores/useSessionStore";

interface ProtectedRouteProps {
  children: ReactNode;
  /** Roles que pueden entrar. Sin este prop basta con tener sesión. */
  allowedRoles?: readonly RoleName[];
}

/**
 * Protege la navegación en el frontend. Los permisos definitivos los valida
 * el backend en cada petición.
 */
export function ProtectedRoute({
  children,
  allowedRoles,
}: ProtectedRouteProps) {
  const router = useRouter();
  const status = useSessionStore((state) => state.status);
  const role = useSessionStore((state) => state.role);

  const hasRole =
    !allowedRoles || (role !== null && allowedRoles.includes(role));
  const canEnter = status === "authenticated" && hasRole;

  useEffect(() => {
    if (status === "anonymous") {
      router.replace("/login");
      return;
    }

    if (status === "authenticated" && !hasRole) {
      notify.error("No tienes permiso para entrar a esa página.");
      router.replace(getHomeForRole(role));
    }
  }, [router, status, hasRole, role]);

  if (!canEnter) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          fontFamily: "var(--font-sans)",
        }}
      >
        Cargando...
      </div>
    );
  }

  return <>{children}</>;
}
