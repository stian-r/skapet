import { expect, test } from "@playwright/test";

test("forsiden sender til ukeplanen", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/uke$/);
  await expect(page.getByRole("heading", { name: "Uke" })).toBeVisible();
});

test("bunnmenyen navigerer mellom fanene", async ({ page }) => {
  await page.goto("/uke");
  const nav = page.getByRole("navigation", { name: "Hovedmeny" });

  for (const tab of ["Handleliste", "Kjøleskap", "Oppskrifter", "Uke"]) {
    await nav.getByRole("link", { name: tab }).click();
    await expect(page.getByRole("heading", { name: tab })).toBeVisible();
    await expect(nav.getByRole("link", { name: tab })).toHaveAttribute(
      "aria-current",
      "page",
    );
  }
});
