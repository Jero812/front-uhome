import { expect, test } from "@playwright/test";

import { loginViaUI, ROLE_HOME_PATH } from "./helpers/auth";
import { cleanupTemporaryAmenity } from "./helpers/cleanup";
import {
  createUniqueTag,
  getMissingEnvHint,
  getRoleCredentials,
} from "./helpers/env";

test.describe("Admin: catálogo de amenidades", () => {
  test("permite crear, editar inline y eliminar una amenidad temporal", async ({
    page,
    request,
  }) => {
    const admin = getRoleCredentials("admin");
    test.skip(!admin, getMissingEnvHint("admin"));

    const tag = createUniqueTag("amenidad");
    const initialName = `E2E Amenidad ${tag}`;
    const updatedName = `${initialName} editada`;

    let createdAmenityId: number | null = null;
    let deletedViaUI = false;

    try {
      await loginViaUI(page, admin!, ROLE_HOME_PATH.admin);

      await expect(
        page.getByRole("heading", { name: "Panel de administración" }),
      ).toBeVisible();

      const amenitiesCard = page.getByRole("article", { name: "Amenidades" });
      await expect(
        amenitiesCard.getByLabel("Nombre de nueva amenidad"),
      ).toBeVisible();

      // 1. Crear amenidad temporal
      await amenitiesCard
        .getByLabel("Nombre de nueva amenidad")
        .fill(initialName);

      const createResponsePromise = page.waitForResponse(
        (response) =>
          response.request().method() === "POST" &&
          response.url().endsWith("/amenities"),
      );

      await amenitiesCard.getByRole("button", { name: "Agregar" }).click();

      const createResponse = await createResponsePromise;
      expect(createResponse.ok()).toBeTruthy();

      const created = (await createResponse.json()) as { id?: number };
      if (typeof created.id === "number") {
        createdAmenityId = created.id;
      }

      await expect(
        amenitiesCard.getByText(initialName, { exact: true }),
      ).toBeVisible();

      // 2. Editar inline la amenidad recién creada
      await amenitiesCard
        .getByRole("button", { name: `Editar ${initialName}` })
        .click();

      const editInput = amenitiesCard.getByLabel(`Editar ${initialName}`);
      await editInput.fill(updatedName);

      const updateResponsePromise = page.waitForResponse(
        (response) =>
          response.request().method() === "PATCH" &&
          response.url().includes("/amenities/"),
      );

      await amenitiesCard.getByRole("button", { name: "Guardar" }).click();

      const updateResponse = await updateResponsePromise;
      expect(updateResponse.ok()).toBeTruthy();

      await expect(
        amenitiesCard.getByText(updatedName, { exact: true }),
      ).toBeVisible();
      await expect(
        amenitiesCard.getByText(initialName, { exact: true }),
      ).toBeHidden();

      // 3. Eliminar con confirmación inline
      await amenitiesCard
        .getByRole("button", { name: `Eliminar ${updatedName}` })
        .click();

      const confirmBox = amenitiesCard.getByRole("alert");
      await expect(confirmBox).toBeVisible();

      const deleteResponsePromise = page.waitForResponse(
        (response) =>
          response.request().method() === "DELETE" &&
          response.url().includes("/amenities/"),
      );

      await confirmBox.getByRole("button", { name: "Eliminar" }).click();

      const deleteResponse = await deleteResponsePromise;
      expect(deleteResponse.ok()).toBeTruthy();

      await expect(
        amenitiesCard.getByText(updatedName, { exact: true }),
      ).toBeHidden();
      deletedViaUI = true;
    } finally {
      if (createdAmenityId !== null && !deletedViaUI) {
        await cleanupTemporaryAmenity(request, createdAmenityId);
      }
    }
  });
});
