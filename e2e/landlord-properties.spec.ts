import { expect, test, type Locator, type Page } from "@playwright/test";

import { loginViaUI, ROLE_HOME_PATH } from "./helpers/auth";
import { cleanupTemporaryProperty } from "./helpers/cleanup";
import {
  createUniqueTag,
  getMissingEnvHint,
  getRoleCredentials,
} from "./helpers/env";

async function findPropertyCardAcrossPages(
  page: Page,
  propertyName: string,
): Promise<Locator> {
  const card = page.locator("article", {
    has: page.getByRole("link", { name: propertyName, exact: true }),
  });

  for (let attempt = 0; attempt < 10; attempt += 1) {
    if (await card.isVisible()) {
      return card;
    }

    const nextButton = page.getByRole("button", { name: /Siguiente/i });
    const hasNext =
      (await nextButton.count()) > 0 && (await nextButton.isEnabled());

    if (!hasNext) {
      break;
    }

    await nextButton.click();
  }

  return card;
}

test.describe("Landlord: gestión de propiedades propias", () => {
  test("permite publicar una propiedad temporal, cambiar disponibilidad y eliminarla", async ({
    page,
    request,
  }) => {
    const landlord = getRoleCredentials("landlord");
    test.skip(!landlord, getMissingEnvHint("landlord"));

    const tag = createUniqueTag("vivienda");
    const propertyName = `E2E Vivienda ${tag}`;

    let createdPropertyId: number | null = null;
    let deletedViaUI = false;

    try {
      await loginViaUI(page, landlord!, ROLE_HOME_PATH.landlord);

      await page.getByRole("link", { name: /Publicar propiedad/i }).click();
      await expect(page).toHaveURL(/\/landlord\/new$/);

      await expect(page.getByLabel("Nombre")).toBeVisible();

      await page.getByLabel("Nombre").fill(propertyName);
      await page
        .getByLabel("Descripción")
        .fill("Propiedad temporal creada para validar el flujo E2E de landlord.");
      await page.getByLabel("Dirección").fill("Calle 100 #10-20");
      await page.getByLabel("Precio al mes (COP)").fill("1150000");
      await page.getByLabel("Distancia al campus (metros)").fill("850");
      await expect(page.getByLabel("Tipo de vivienda")).not.toHaveValue("");

      const createResponsePromise = page.waitForResponse(
        (response) =>
          response.request().method() === "POST" &&
          response.url().endsWith("/properties"),
      );

      await page.getByRole("button", { name: "Guardar" }).click();

      const createResponse = await createResponsePromise;
      expect(createResponse.ok()).toBeTruthy();

      const created = (await createResponse.json()) as { id?: number };
      if (typeof created.id === "number") {
        createdPropertyId = created.id;
      }

      await expect(page).toHaveURL(/\/landlord$/);
      await expect(
        page.getByRole("heading", { name: "Mis propiedades" }),
      ).toBeVisible();

      const propertyCard = await findPropertyCardAcrossPages(
        page,
        propertyName,
      );
      await expect(propertyCard).toBeVisible();

      // Cambiar disponibilidad de Disponible -> No disponible
      const toggleResponsePromise = page.waitForResponse(
        (response) =>
          response.request().method() === "PATCH" &&
          response.url().includes("/properties/"),
      );

      await propertyCard
        .getByRole("button", { name: "Marcar no disponible" })
        .click();

      const toggleResponse = await toggleResponsePromise;
      expect(toggleResponse.ok()).toBeTruthy();

      await expect(
        propertyCard.getByRole("button", { name: "Marcar disponible" }),
      ).toBeVisible();

      // Eliminar propiedad con confirmación inline
      await propertyCard.getByRole("button", { name: "Eliminar" }).click();
      await expect(propertyCard.getByRole("alert")).toBeVisible();

      const deleteResponsePromise = page.waitForResponse(
        (response) =>
          response.request().method() === "DELETE" &&
          response.url().includes("/properties/"),
      );

      await propertyCard
        .getByRole("button", { name: "Confirmar eliminación" })
        .click();

      const deleteResponse = await deleteResponsePromise;
      expect(deleteResponse.ok()).toBeTruthy();

      await expect(propertyCard).toBeHidden();
      deletedViaUI = true;
    } finally {
      if (createdPropertyId !== null && !deletedViaUI) {
        await cleanupTemporaryProperty(request, landlord!, createdPropertyId);
      }
    }
  });
});
