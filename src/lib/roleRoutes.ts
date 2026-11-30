import type { RoleName } from "@/stores/useSessionStore";

/** Página privada que pueden ver todos los roles. */
export const DEFAULT_HOME = "/properties";

/**
 * Página de inicio de cada rol después de iniciar sesión.
 *
 * Las páginas /landlord y /admin todavía no existen. Cuando se creen, basta
 * con cambiar aquí su valor.
 */
const ROLE_HOME: Record<RoleName, string> = {
  student: "/properties",
  landlord: DEFAULT_HOME, // Previsto: "/landlord"
  admin: DEFAULT_HOME, // Previsto: "/admin"
};

export function getHomeForRole(role: RoleName | null): string {
  return role ? ROLE_HOME[role] : DEFAULT_HOME;
}
