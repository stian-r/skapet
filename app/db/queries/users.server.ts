import { count, eq } from "drizzle-orm";
import { db } from "~/db/client.server";
import { user } from "~/db/schema";

export async function countUsers(): Promise<number> {
  const [row] = await db.select({ n: count() }).from(user);
  return row?.n ?? 0;
}

export async function deleteUser(userId: string): Promise<void> {
  await db.delete(user).where(eq(user.id, userId));
}
