import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "~/lib/env.server";
import * as schema from "./schema";

export function createDb(url: string) {
  const client = postgres(url);
  return {
    db: drizzle({ client, schema, casing: "snake_case" }),
    close: () => client.end(),
  };
}

export type Db = ReturnType<typeof createDb>["db"];

// Én tilkoblingspool per prosess. Lagres på globalThis så Vite HMR ikke lekker tilkoblinger i dev.
const globalForDb = globalThis as unknown as {
  __skapetDb?: ReturnType<typeof createDb>;
};

globalForDb.__skapetDb ??= createDb(env.DATABASE_URL);

export const db = globalForDb.__skapetDb.db;
