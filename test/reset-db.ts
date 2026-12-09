import { sql } from "drizzle-orm";
import { beforeEach } from "vitest";
import { db } from "~/db/client.server";

// Sikring: dette oppsettet sletter alt, så det skal aldri kunne treffe dev-databasen.
if (
  !process.env.TEST_DATABASE_URL ||
  process.env.DATABASE_URL !== process.env.TEST_DATABASE_URL
) {
  throw new Error(
    "Integrasjonstestene må kjøre mot TEST_DATABASE_URL. Avbryter før noe slettes.",
  );
}

// Tømmer alle tabeller i public-skjemaet før hver test. Migrasjonstabellen ligger i
// drizzle-skjemaet og blir stående.
beforeEach(async () => {
  const tables = await db.execute<{ tablename: string }>(
    sql`select tablename from pg_tables where schemaname = 'public'`,
  );
  if (tables.length === 0) return;
  const names = tables.map((t) => `"public"."${t.tablename}"`).join(", ");
  await db.execute(sql.raw(`truncate ${names} restart identity cascade`));
});
