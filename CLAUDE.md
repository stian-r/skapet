# Skapet

Middagsplanlegger for én husstand: ukeplan, handleliste og kjøleskap med mengder. Mobil først.

## Stack

React Router v8 (framework mode, SSR) · TypeScript strict · Tailwind v4 · shadcn/ui på Base UI (`base-nova`) · Drizzle + Postgres · Better Auth · Zod · Vitest · Playwright · Biome · pnpm 12.

React Router v8 og Vite 8 er nyere enn mye eksempelkode på nettet. Les `.agents/skills/react-router/SKILL.md` og dokumentasjonen i `node_modules/react-router/docs/` før du skriver ruter, loaders, actions eller middleware.

## Kommandoer

```sh
pnpm db:up          # Postgres i Docker (port 5434, databasene skapet og skapet_test)
pnpm dev            # dev-server, leser .env
pnpm lint           # Biome + TODO-sjekk (pnpm format for å fikse formatering)
pnpm typecheck
pnpm test           # Vitest: enhetstester + integrasjonstester mot skapet_test
pnpm test:e2e       # Playwright mot produksjonsbygg og tom skapet_test, Pixel 7-viewport
pnpm db:generate    # ny migrasjon fra app/db/schema.ts
pnpm db:migrate
```

Før commit: `pnpm lint && pnpm typecheck && pnpm test`.

## Arkitektur

- `app/domain/` – ren domenelogikk (enheter, handlelisteberegning, lagertrekk). Ingen DB, ingen React. Tettest testdekning her; tester ligger ved siden av (`*.test.ts`).
- `app/db/schema.ts` – Drizzle-skjema. Alle husstandsdata har `household_id`.
- `app/db/queries/` – all DB-tilgang. Hver funksjon tar `householdId`. Ingen rå queries i ruter.
- `app/routes/` – ruter, registrert manuelt i `app/routes.ts`. Filnavn på engelsk, URL-er på norsk (`/uke`, `/handleliste`, `/kjoleskap`, `/oppskrifter`).
- `app/components/ui/` – generert av shadcn. Ikke rediger for hånd utover det som trengs; legg til med `pnpm dlx shadcn@latest add <navn>` og sjekk at importen blir `~/lib/utils`. CLI-en skriver `"cn"` og legger til en `cn`-pakke; rett importen og kjør `pnpm remove cn`.
- Server-only kode har `.server.ts`-suffiks.

Lagdelingen håndheves av Biome (`noRestrictedImports` i `biome.json`): `domain/` kan ikke importere React, ruter eller database, og ruter/komponenter kan ikke importere Drizzle eller db-klienten direkte.

### Innlogging

- Better Auth kalles bare fra server-kode (`auth.api.*` i actions og middleware). HTTP-handleren er ikke montert, så det finnes ingen offentlig registrering.
- Ruter under `routes/app-layout.tsx` er beskyttet av `requireUser`. Hent brukeren og husstanden med `context.get(currentUserContext)`.
- Første bruker oppretter husstanden. Senere brukere kommer bare inn via invitasjonslenke.
- Better Auth-tabellene i `schema.ts` er skrevet for hånd etter `@better-auth/core` (CLI-en er utdatert). Sjekk dem mot `db/get-tables` når Better Auth oppgraderes.
- Lenker med knappestil: bruk `<Link className={buttonVariants(...)}>`, ikke `Button render={<Link />}`, som gir `role="button"`.

## Domeneregler

- Hver ingrediens har én basisenhet som mengder lagres i: g (vekt), ml (volum) eller en egen telleenhet (stk, boks, pk, fedd, bunt). Konvertering skjer bare innen vekt og volum. Telleenheter konverteres aldri, så 1 boks og 1 stk er ulike ting.
- Ingrediensnavn er unike per husstand uten hensyn til store og små bokstaver. En ingrediens som allerede finnes, beholder basisenheten sin.
- Mengde i en oppskrift er valgfri («etter smak»).
- Ukeplanen har maks én middag per dag, og den er alltid en oppskrift. Porsjoner kopieres fra oppskriften og kan justeres per dag. Slettes oppskriften, forsvinner den fra planen.
- Datoer i ukeplanen er kalenderdatoer (`YYYY-MM-DD`, se `domain/week.ts`). Uker er ISO-uker fra mandag, og «i dag» er alltid norsk tid.
- «Har alltid»-ingredienser kommer aldri på handlelisten og lagerføres ikke.
- Lager blir aldri negativt.
- Handleliste = ukens ikke-lagde middager (skalert på porsjoner) − kjøleskap. Avhukede og manuelle linjer røres ikke ved ny synk.
- «Fullfør handletur» flytter avhukede varer inn i kjøleskapet. «Laget» trekker oppskriften fra lageret etter bekreftelse.

## Konvensjoner

Få regler. Det som kan sjekkes av et verktøy, sjekkes av et verktøy.

### Språk

- Kode på engelsk: identifikatorer, tabeller, kolonner, filnavn.
- Alt mennesker leser er på norsk bokmål: UI-tekst, URL-er (uten æøå), commits, PR-er, kommentarer, testnavn og docs.
- UI-tekst skrives rett i komponentene. Ingen i18n før det faktisk trengs.

### Ordliste

Bruk alltid disse oversettelsene, ikke synonymer. Nye domeneord legges inn her i samme PR som innfører dem.

| Norsk (UI)                        | Kode                                         |
| --------------------------------- | -------------------------------------------- |
| husstand                          | `household`                                  |
| medlem                            | `householdMember`                            |
| invitasjon                        | `invitation`                                 |
| oppskrift                         | `recipe`                                     |
| ingrediens                        | `ingredient`                                 |
| ingrediens i en oppskrift         | `recipeIngredient`                           |
| porsjoner                         | `servings`                                   |
| mengde / enhet                    | `quantity` / `unit`                          |
| basisenhet                        | `baseUnit`                                   |
| ukeplan / middag på en dag        | `mealPlan` / `mealPlanEntry`                 |
| handleliste / linje               | `shoppingList` / `shoppingListItem`          |
| kjøleskap                         | `inventory` / `inventoryItem`                |
| har alltid                        | `alwaysHave`                                 |
| enhetsfamilie (vekt/volum/antall) | `unitFamily` (`weight` / `volume` / `count`) |
| laget                             | `cooked`                                     |
| fullfør handletur                 | `completeShoppingTrip`                       |

### Teknisk gjeld

- Snarveier er lov, men skal merkes `TODO(#123): …` med et GitHub-issue. `pnpm lint` stopper TODO/FIXME/HACK uten issue.
- Ingen `any`, `@ts-ignore` eller `biome-ignore` uten en kommentar som forklarer hvorfor.
- Ikke bygg for fremtidige behov. Lag en abstraksjon først når den har to konkrete brukere.
- En ny avhengighet må begrunnes i commit-meldingen. Foretrekk plattformen og det vi allerede har.
- Skjemaet endres bare via genererte Drizzle-migrasjoner (`pnpm db:generate`). En migrasjon som er merget, redigeres aldri.

### Tester (etter risiko)

- `app/domain/` har alltid enhetstester.
- `app/db/queries/` har integrasjonstester mot `skapet_test`, også for at én husstand ikke ser en annens data.
- Hver brukerflyt har én e2e-test for hovedløpet.
- Ren visning testes ikke separat. Vi har ikke noe krav om dekningsprosent.

### Commits og PR-er

- Små commits med én logisk endring hver. Conventional commits-prefiks (`feat:`, `fix:`, `refactor:`, `chore:`, `test:`, `docs:`), beskrivelse på norsk.
- Én PR per fase eller mindre. CI skal være grønn før merge.
