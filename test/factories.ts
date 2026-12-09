import { db } from "~/db/client.server";
import { user } from "~/db/schema";

let seq = 0;

/** Lager en bruker direkte i databasen, uten passord. Bare for tester. */
export async function createTestUser(name = "Test") {
  seq += 1;
  const [row] = await db
    .insert(user)
    .values({
      id: `test-user-${seq}-${crypto.randomUUID()}`,
      name,
      email: `test${seq}-${crypto.randomUUID()}@example.com`,
    })
    .returning();
  if (!row) throw new Error("Klarte ikke å lage testbruker");
  return row;
}
