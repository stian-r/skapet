import { expect, test as setup } from "@playwright/test";
import { owner, ownerStorageState } from "./fixtures";

setup("første bruker oppretter husstanden", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/registrer$/);
  await expect(page.getByText("Opprett husstanden")).toBeVisible();

  await page.getByLabel("Navn på husstanden").fill(owner.household);
  await page.getByLabel("Ditt navn").fill(owner.name);
  await page.getByLabel("E-post").fill(owner.email);
  await page.getByLabel("Passord").fill(owner.password);
  await page.getByRole("button", { name: "Opprett husstand" }).click();

  await expect(page).toHaveURL(/\/uke$/);
  await page.context().storageState({ path: ownerStorageState });
});
