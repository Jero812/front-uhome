import { expect, test } from "@playwright/test";

import { loginViaUI, ROLE_HOME_PATH } from "./helpers/auth";
import { cleanupFavorite } from "./helpers/cleanup";
import { getMissingEnvHint, getRoleCredentials } from "./helpers/env";

test.describe("Student: favoritos", () => {
  test("permite agregar una propiedad a favoritos, verla en /favorites y quitarla", async ({
    page,
    request,
  }) => {
    const student = getRoleCredentials("student");
    test.skip(!student, getMissingEnvHint("student"));

    let savedPropertyId: number | null = null;
    let removedViaUI = false;

    try {
      await loginViaUI(page, student!, ROLE_HOME_PATH.student);

      const addFavoriteButton = page
        .getByRole("button", { name: /^Agregar .+ a favoritos$/ })
        .first();
      await expect(addFavoriteButton).toBeVisible();

      const ariaLabel = await addFavoriteButton.getAttribute("aria-label");
      expect(ariaLabel).toBeTruthy();

      const propertyName = ariaLabel!
        .replace(/^Agregar /, "")
        .replace(/ a favoritos$/, "");

      const addResponsePromise = page.waitForResponse(
        (response) =>
          response.request().method() === "POST" &&
          response.url().endsWith("/favorites"),
      );

      await addFavoriteButton.click();

      const addResponse = await addResponsePromise;
      expect(addResponse.ok()).toBeTruthy();

      const saved = (await addResponse.json()) as { propertyId?: number };
      if (typeof saved.propertyId === "number") {
        savedPropertyId = saved.propertyId;
      }

      await expect(
        page.getByRole("button", {
          name: `Quitar ${propertyName} de favoritos`,
        }),
      ).toHaveAttribute("aria-pressed", "true");

      await page.getByRole("link", { name: "Favoritos" }).click();
      await expect(page).toHaveURL(/\/favorites$/);

      const favoriteLink = page
        .getByRole("link", { name: propertyName, exact: true })
        .first();
      await expect(favoriteLink).toBeVisible();

      const removeResponsePromise = page.waitForResponse(
        (response) =>
          response.request().method() === "DELETE" &&
          response.url().includes("/favorites/user/"),
      );

      await page
        .getByRole("button", { name: `Quitar ${propertyName} de favoritos` })
        .first()
        .click();

      const removeResponse = await removeResponsePromise;
      expect(removeResponse.ok()).toBeTruthy();

      await expect(favoriteLink).toBeHidden();
      removedViaUI = true;
    } finally {
      if (savedPropertyId !== null && !removedViaUI) {
        await cleanupFavorite(request, student!, savedPropertyId);
      }
    }
  });
});
