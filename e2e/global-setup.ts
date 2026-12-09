import { prepareTestDatabase, requireTestDatabaseUrl } from "../test/db";

// E2E starter alltid fra en tom testdatabase, så første bruker kan opprette husstanden.
export default async function globalSetup() {
  await prepareTestDatabase(requireTestDatabaseUrl(), { truncate: true });
}
