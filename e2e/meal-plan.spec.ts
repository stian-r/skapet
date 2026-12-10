import { expect, test } from "@playwright/test";

test("planlegg middag for i dag, juster porsjoner og fjern den", async ({
  page,
}) => {
  await page.goto("/oppskrifter/ny");
  await page
    .getByRole("textbox", { name: "Navn", exact: true })
    .fill("Lasagne");
  await page.getByRole("textbox", { name: "Porsjoner" }).fill("4");
  await page.getByRole("button", { name: "Lagre oppskrift" }).click();
  await expect(page.getByRole("heading", { name: "Lasagne" })).toBeVisible();

  await page.goto("/uke");
  const todayRow = page.locator("a[aria-current=date]");
  await expect(todayRow).toContainText("Velg middag");
  await todayRow.click();

  await page.getByRole("button", { name: /Lasagne/ }).click();
  await expect(page).toHaveURL(/\/uke\?uke=\d{4}-W\d{2}$/);
  await expect(todayRow).toContainText("Lasagne");
  await expect(todayRow).toContainText("4 porsjoner");

  await todayRow.click();
  const planned = page.getByRole("region", { name: "Planlagt middag" });
  await planned.getByRole("button", { name: "Flere porsjoner" }).click();
  await expect(planned.getByText("5 porsjoner")).toBeVisible();
  await page.getByRole("link", { name: "Tilbake" }).click();
  await expect(todayRow).toContainText("5 porsjoner");

  await todayRow.click();
  await page.getByRole("button", { name: "Fjern middag" }).click();
  await expect(todayRow).toContainText("Velg middag");
});

test("blar til neste uke og tilbake til denne", async ({ page }) => {
  await page.goto("/uke");
  const heading = page.getByRole("heading", { level: 1 });
  const thisWeek = await heading.textContent();

  await page.getByRole("link", { name: "Neste uke" }).click();
  await expect(heading).not.toHaveText(thisWeek ?? "");
  await expect(page.locator("a[aria-current=date]")).toHaveCount(0);

  await page.getByRole("link", { name: "Gå til denne uka" }).click();
  await expect(heading).toHaveText(thisWeek ?? "");
  await expect(page.locator("a[aria-current=date]")).toHaveCount(1);
});
