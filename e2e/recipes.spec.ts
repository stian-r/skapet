import { expect, type Page, test } from "@playwright/test";

function line(page: Page, n: number) {
  return {
    name: page.getByRole("combobox", { name: `Navn på ingrediens ${n}` }),
    quantity: page.getByRole("textbox", { name: `Mengde for ingrediens ${n}` }),
    unit: page.getByRole("combobox", { name: `Enhet for ingrediens ${n}` }),
  };
}

test("lag, vis, rediger og slett en oppskrift", async ({ page }) => {
  await page.goto("/oppskrifter");
  await page.getByRole("link", { name: "Ny", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Ny oppskrift" }),
  ).toBeVisible();

  await page.getByRole("textbox", { name: "Navn" }).fill("Taco");
  await line(page, 1).name.fill("Kjøttdeig");
  await line(page, 1).quantity.fill("0,4");
  await line(page, 1).unit.selectOption("kg");
  await page.getByRole("button", { name: "Legg til ingrediens" }).click();
  await line(page, 2).name.fill("Rømme");
  await line(page, 2).quantity.fill("1 1/2");
  await line(page, 2).unit.selectOption("dl");
  await page.getByRole("button", { name: "Lagre oppskrift" }).click();

  await expect(page.getByRole("heading", { name: "Taco" })).toBeVisible();
  const ingredients = page.getByRole("region", { name: /Ingredienser/ });
  await expect(ingredients).toContainText("4 porsjoner");
  await expect(ingredients.getByRole("listitem")).toHaveText([
    "Kjøttdeig0,4 kg",
    "Rømme1,5 dl",
  ]);

  await page.getByRole("link", { name: "Rediger" }).click();
  // En kjent ingrediens kan bare få enheter fra sin egen enhetsfamilie.
  await expect(line(page, 1).unit.getByRole("option")).toHaveText(["g", "kg"]);
  await page.getByRole("textbox", { name: "Porsjoner" }).fill("6");
  await page.getByRole("button", { name: "Fjern Rømme" }).click();
  await page.getByRole("button", { name: "Lagre endringer" }).click();

  await expect(ingredients).toContainText("6 porsjoner");
  await expect(ingredients.getByRole("listitem")).toHaveText([
    "Kjøttdeig0,4 kg",
  ]);

  await page.getByRole("button", { name: "Slett", exact: true }).click();
  await page.getByRole("button", { name: "Slett oppskrift" }).click();
  await expect(page).toHaveURL(/\/oppskrifter$/);
  await expect(page.getByRole("link", { name: /^Taco/ })).toHaveCount(0);
});

test("ugyldig mengde gir feil på raden og beholder det som er skrevet", async ({
  page,
}) => {
  await page.goto("/oppskrifter/ny");
  await page.getByRole("textbox", { name: "Navn" }).fill("Pannekaker");
  await line(page, 1).name.fill("Hvetemel");
  await line(page, 1).quantity.fill("litt");
  await page.getByRole("button", { name: "Lagre oppskrift" }).click();

  await expect(
    page.getByText("Skriv mengden som et tall, f.eks. 2, 1,5 eller 1/2."),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/oppskrifter\/ny$/);
  await expect(line(page, 1).name).toHaveValue("Hvetemel");
  await expect(line(page, 1).quantity).toHaveValue("litt");
});
