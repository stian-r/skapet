import { prepareTestDatabase, requireTestDatabaseUrl } from "./db";

// Kjøres én gang før integrasjonstestene: bringer testdatabasen opp til siste migrasjon.
export default async function globalSetup() {
  await prepareTestDatabase(requireTestDatabaseUrl(), { truncate: false });
}
