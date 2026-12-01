import { expect, test } from "@playwright/test";

import { loginViaUI, logoutViaUI, ROLE_HOME_PATH } from "./helpers/auth";
import { cleanupTemporaryUser } from "./helpers/cleanup";
import {
  createUniqueTag,
  getApiUrl,
  getMissingEnvHint,
  getRoleCredentials,
} from "./helpers/env";

test.describe("Autenticación", () => {
  test("muestra un mensaje de error con credenciales incorrectas", async ({
    page,
  }) => {
    await page.goto("/login");

    await page
      .getByPlaceholder("Correo electrónico")
      .fill("e2e.noexiste@example.com");
    await page.getByPlaceholder("Contraseña").fill("clave-incorrecta-123");
    await page.getByRole("button", { name: "Iniciar sesión" }).click();

    await expect(
      page.getByRole("alert").filter({ hasText: "Credenciales inválidas" }),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
  });

  test("permite iniciar sesión con un estudiante y cerrar sesión", async ({
    page,
  }) => {
    const student = getRoleCredentials("student");
    test.skip(!student, getMissingEnvHint("student"));

    await loginViaUI(page, student!, ROLE_HOME_PATH.student);
    await expect(
      page.getByRole("searchbox", { name: "Buscar propiedades" }),
    ).toBeVisible();

    await logoutViaUI(page);

    await page.goto("/properties");
    await expect(page).toHaveURL(/\/login$/);
  });

  test("registra un usuario temporal, inicia sesión y limpia el registro creado", async ({
    page,
    request,
  }) => {
    const admin = getRoleCredentials("admin");
    const apiUrl = getApiUrl();
    test.skip(
      !admin || !apiUrl,
      "Esta prueba requiere E2E_ADMIN_EMAIL, E2E_ADMIN_PASSWORD y E2E_API_URL para eliminar de forma segura el usuario temporal creado.",
    );

    const tag = createUniqueTag("user");
    const email = `e2e.${tag}@example.com`;
    const password = `E2ePass!${tag.slice(-6)}`;
    const username = `e2e_${tag.replace(/-/g, "_")}`;

    let createdUserId: number | null = null;

    try {
      await page.goto("/register");

      await page.getByPlaceholder("Correo electrónico").fill(email);
      await page.getByPlaceholder("Contraseña").fill(password);
      await page.getByPlaceholder("Nombre completo").fill("Estudiante E2E");
      await page.getByPlaceholder("Nombre de usuario").fill(username);

      const registerResponsePromise = page.waitForResponse(
        (response) =>
          response.request().method() === "POST" &&
          response.url().endsWith("/users"),
      );

      await page.getByRole("button", { name: "Crear cuenta" }).click();

      const registerResponse = await registerResponsePromise;
      expect(registerResponse.status()).toBe(201);

      const createdUser = (await registerResponse.json()) as {
        id?: number | string;
      };
      if (createdUser.id !== undefined) {
        createdUserId = Number(createdUser.id);
      }

      await expect(page).toHaveURL(/\/login$/);

      await loginViaUI(page, { email, password }, ROLE_HOME_PATH.student);
      await expect(
        page.getByRole("searchbox", { name: "Buscar propiedades" }),
      ).toBeVisible();

      await logoutViaUI(page);
    } finally {
      if (createdUserId !== null) {
        await cleanupTemporaryUser(request, createdUserId, email);
      }
    }
  });
});
