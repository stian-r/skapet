import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

export function requireTestDatabaseUrl(): string {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error("TEST_DATABASE_URL mangler. Se .env.example.");
  return url;
}

/** Migrerer testdatabasen og tømmer eventuelt alle tabeller. Bare for tester. */
export async function prepareTestDatabase(
  url: string,
  { truncate }: { truncate: boolean },
) {
  const client = postgres(url, { max: 1, onnotice: () => {} });
  try {
    await migrate(drizzle({ client }), { migrationsFolder: "drizzle" });
    if (truncate) {
      const tables = await client<{ tablename: string }[]>`
        select tablename from pg_tables where schemaname = 'public'`;
      if (tables.length > 0) {
        const names = tables.map((t) => `"public"."${t.tablename}"`).join(", ");
        await client.unsafe(`truncate ${names} restart identity cascade`);
      }
    }
  } finally {
    await client.end();
  }
}
