import type { NavbarLink } from "../components/ui/Navbar";
import type { RoleName } from "../stores/useSessionStore";

export interface AppNavLink extends NavbarLink {
  /** Roles que ven el enlace. Sin este campo lo ven todos. */
  roles?: readonly RoleName[];
}

/** Roles que el backend autoriza en /favorites. */
export const FAVORITES_ROLES: readonly RoleName[] = ["student", "admin"];

/** Enlaces del navbar en las pantallas autenticadas. */
export const appNavLinks: AppNavLink[] = [
  { label: "Inicio", href: "/" },
  { label: "Buscar", href: "/properties" },
  { label: "Favoritos", href: "/favorites", roles: ["student"] },
  { label: "Perfil", href: "/profile", roles: ["student"] },
  { label: "Mis propiedades", href: "/landlord", roles: ["landlord"] },
  { label: "Administración", href: "/admin", roles: ["admin"] },
];
