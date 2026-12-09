import { expect, test } from "@playwright/test";
import { owner, signedOut } from "./fixtures";

test.describe("uten innlogging", () => {
  test.use({ storageState: signedOut });

  test("beskyttede sider sender til innlogging og tilbake etterpå", async ({
    page,
  }) => {
    await page.goto("/handleliste");
    await expect(page).toHaveURL(/\/logg-inn\?neste=%2Fhandleliste$/);

    await page.getByLabel("E-post").fill(owner.email);
    await page.getByLabel("Passord").fill(owner.password);
    await page.getByRole("button", { name: "Logg inn" }).click();

    await expect(page).toHaveURL(/\/handleliste$/);
  });

  test("feil passord gir feilmelding", async ({ page }) => {
    await page.goto("/logg-inn");
    await page.getByLabel("E-post").fill(owner.email);
    await page.getByLabel("Passord").fill("feil-passord");
    await page.getByRole("button", { name: "Logg inn" }).click();

    await expect(page.getByText("Feil e-post eller passord.")).toBeVisible();
  });

  test("registrering uten invitasjon er stengt", async ({ page }) => {
    await page.goto("/registrer");
    await expect(page.getByText("Du trenger en invitasjon")).toBeVisible();
  });
});

test("invitert bruker blir med i husstanden, og lenken kan bare brukes én gang", async ({
  page,
  browser,
}) => {
  await page.goto("/husstand");
  await page.getByRole("button", { name: "Lag invitasjonslenke" }).click();
  const link = await page.getByLabel("Invitasjonslenke").inputValue();

  const guest = await browser.newContext({ storageState: signedOut });
  const guestPage = await guest.newPage();
  await guestPage.goto(link);
  await expect(
    guestPage.getByText(`Bli med i ${owner.household}`),
  ).toBeVisible();

  await guestPage.getByLabel("Ditt navn").fill("Kari Gjest");
  await guestPage.getByLabel("E-post").fill("kari@example.com");
  await guestPage.getByLabel("Passord").fill("kari-passord");
  await guestPage.getByRole("button", { name: "Bli med" }).click();
  await expect(guestPage).toHaveURL(/\/uke$/);

  await guestPage.goto("/husstand");
  await expect(
    guestPage.getByRole("heading", { name: owner.household }),
  ).toBeVisible();
  await expect(guestPage.getByText("Ola Eier")).toBeVisible();
  await guest.close();

  const late = await browser.newContext({ storageState: signedOut });
  const latePage = await late.newPage();
  await latePage.goto(link);
  await expect(
    latePage.getByText("Denne invitasjonen er allerede brukt."),
  ).toBeVisible();
  await late.close();
});

test("utlogging", async ({ browser }) => {
  // Egen innlogging, så utloggingen ikke ugyldiggjør sesjonen andre tester bruker.
  const context = await browser.newContext({ storageState: signedOut });
  const page = await context.newPage();
  await page.goto("/logg-inn");
  await page.getByLabel("E-post").fill(owner.email);
  await page.getByLabel("Passord").fill(owner.password);
  await page.getByRole("button", { name: "Logg inn" }).click();
  await expect(page).toHaveURL(/\/uke$/);

  await page.goto("/husstand");
  await page.getByRole("button", { name: "Logg ut" }).click();
  await expect(page).toHaveURL(/\/logg-inn$/);

  await page.goto("/uke");
  await expect(page).toHaveURL(/\/logg-inn/);
  await context.close();
});
