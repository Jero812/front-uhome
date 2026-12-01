import { expect, type Page } from "@playwright/test";

import type { E2ERole, RoleCredentials } from "./env";

export const ROLE_HOME_PATH: Record<E2ERole, string> = {
  student: "/properties",
  landlord: "/landlord",
  admin: "/admin",
};

function escapeForRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Inicia sesión a través del formulario real de /login usando los selectores
 * accesibles de la interfaz.
 */
export async function loginViaUI(
  page: Page,
  credentials: RoleCredentials,
  expectedPath?: string,
): Promise<void> {
  await page.goto("/login");

  await page.getByPlaceholder("Correo electrónico").fill(credentials.email);
  await page.getByPlaceholder("Contraseña").fill(credentials.password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();

  if (expectedPath) {
    const pattern = new RegExp(`${escapeForRegex(expectedPath)}(?:\\?|$)`);
    await expect(page).toHaveURL(pattern);
  }
}

/**
 * Cierra sesión desde el botón real del menú de usuario y verifica la
 * redirección a /login.
 */
export async function logoutViaUI(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page).toHaveURL(/\/login$/);
}
