import { expect, test } from "@playwright/test";

import { loginViaUI, ROLE_HOME_PATH } from "./helpers/auth";
import { getMissingEnvHint, getRoleCredentials } from "./helpers/env";

const PRIVATE_ROUTES = [
  "/properties",
  "/favorites",
  "/profile",
  "/landlord",
  "/admin",
] as const;

test.describe("Protección de rutas y control por rol", () => {
  test("redirige a /login cuando un usuario anónimo intenta entrar a rutas privadas", async ({
    page,
  }) => {
    for (const route of PRIVATE_ROUTES) {
      await page.goto(route);
      await expect(page).toHaveURL(/\/login$/);
    }
  });

  test("impide que un estudiante acceda a /landlord y /admin", async ({
    page,
  }) => {
    const student = getRoleCredentials("student");
    test.skip(!student, getMissingEnvHint("student"));

    await loginViaUI(page, student!, ROLE_HOME_PATH.student);

    await page.goto("/landlord");
    await expect(page).toHaveURL(/\/properties$/);

    await page.goto("/admin");
    await expect(page).toHaveURL(/\/properties$/);
  });

  test("impide que un arrendador acceda a /admin y /favorites", async ({
    page,
  }) => {
    const landlord = getRoleCredentials("landlord");
    test.skip(!landlord, getMissingEnvHint("landlord"));

    await loginViaUI(page, landlord!, ROLE_HOME_PATH.landlord);

    await page.goto("/admin");
    await expect(page).toHaveURL(/\/landlord$/);

    await page.goto("/favorites");
    await expect(page).toHaveURL(/\/landlord$/);
  });

  test("impide que un administrador acceda a /landlord", async ({ page }) => {
    const admin = getRoleCredentials("admin");
    test.skip(!admin, getMissingEnvHint("admin"));

    await loginViaUI(page, admin!, ROLE_HOME_PATH.admin);

    await page.goto("/landlord");
    await expect(page).toHaveURL(/\/admin$/);
  });
});
