# Skapet

Middagsplanlegger for én husstand: ukeplan, handleliste og kjøleskap med mengder. Mobil først.

## Stack

React Router v8 (framework mode, SSR) · TypeScript strict · Tailwind v4 · shadcn/ui på Base UI (`base-nova`) · Drizzle + Postgres · Better Auth · Zod · Vitest · Playwright · Biome · pnpm 12.

React Router v8 og Vite 8 er nyere enn mye eksempelkode på nettet. Les `.agents/skills/react-router/SKILL.md` og dokumentasjonen i `node_modules/react-router/docs/` før du skriver ruter, loaders, actions eller middleware.

## Kommandoer

```sh
pnpm db:up          # Postgres i Docker (port 5434, databasene skapet og skapet_test)
pnpm dev            # dev-server, leser .env
pnpm lint           # Biome (pnpm format for å fikse)
pnpm typecheck
pnpm test           # Vitest
pnpm test:e2e       # Playwright mot produksjonsbygg, Pixel 7-viewport
pnpm db:generate    # ny migrasjon fra app/db/schema.ts
pnpm db:migrate
```

Før commit: `pnpm lint && pnpm typecheck && pnpm test`.

## Arkitektur

- `app/domain/` – ren domenelogikk (enheter, handlelisteberegning, lagertrekk). Ingen DB, ingen React. Tettest testdekning her; tester ligger ved siden av (`*.test.ts`).
- `app/db/schema.ts` – Drizzle-skjema. Alle husstandsdata har `household_id`.
- `app/db/queries/` – all DB-tilgang. Hver funksjon tar `householdId`. Ingen rå queries i ruter.
- `app/routes/` – ruter, registrert manuelt i `app/routes.ts`. Filnavn på engelsk, URL-er på norsk (`/uke`, `/handleliste`, `/kjoleskap`, `/oppskrifter`).
- `app/components/ui/` – generert av shadcn. Ikke rediger for hånd utover det som trengs; legg til med `pnpm dlx shadcn@latest add <navn>` og sjekk at importen blir `~/lib/utils` (CLI-en har skrevet `"cn"` før).
- Server-only kode har `.server.ts`-suffiks.

## Domeneregler

- Hver ingrediens har én enhetsfamilie: vekt (lagres i g), volum (ml) eller antall (stk). Konvertering bare innen familien.
- «Har alltid»-ingredienser kommer aldri på handlelisten og lagerføres ikke.
- Lager blir aldri negativt.
- Handleliste = ukens ikke-lagde middager (skalert på porsjoner) − kjøleskap. Avhukede og manuelle linjer røres ikke ved ny synk.
- «Fullfør handletur» flytter avhukede varer inn i kjøleskapet. «Laget» trekker oppskriften fra lageret etter bekreftelse.

## Konvensjoner

- UI-tekst på norsk (bokmål). Kode, tabeller og kolonner på engelsk.
- Små, fokuserte commits som er lette å reviewe – én logisk endring per commit. Conventional commits-prefiks (`feat:`, `fix:`, `chore:`, `test:`), beskrivelse på norsk.
