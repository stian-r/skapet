import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "~/db/client.server";
import { householdMembers, households, invitations, user } from "~/db/schema";

export type Membership = { householdId: string; householdName: string };

export async function createHouseholdWithMember(input: {
  name: string;
  userId: string;
}): Promise<Membership> {
  return db.transaction(async (tx) => {
    const [household] = await tx
      .insert(households)
      .values({ name: input.name })
      .returning();
    if (!household) throw new Error("Klarte ikke å opprette husstand");
    await tx
      .insert(householdMembers)
      .values({ householdId: household.id, userId: input.userId });
    return { householdId: household.id, householdName: household.name };
  });
}

export async function getMembership(
  userId: string,
): Promise<Membership | null> {
  const [row] = await db
    .select({ householdId: households.id, householdName: households.name })
    .from(householdMembers)
    .innerJoin(households, eq(households.id, householdMembers.householdId))
    .where(eq(householdMembers.userId, userId));
  return row ?? null;
}

export async function listMembers(householdId: string) {
  return db
    .select({ userId: user.id, name: user.name, email: user.email })
    .from(householdMembers)
    .innerJoin(user, eq(user.id, householdMembers.userId))
    .where(eq(householdMembers.householdId, householdId))
    .orderBy(householdMembers.createdAt);
}

export async function createInvitation(input: {
  householdId: string;
  createdByUserId: string;
  tokenHash: string;
  expiresAt: Date;
}): Promise<void> {
  await db.insert(invitations).values(input);
}

export async function findInvitationByTokenHash(tokenHash: string) {
  const [row] = await db
    .select({
      householdId: invitations.householdId,
      householdName: households.name,
      expiresAt: invitations.expiresAt,
      usedAt: invitations.usedAt,
    })
    .from(invitations)
    .innerJoin(households, eq(households.id, invitations.householdId))
    .where(eq(invitations.tokenHash, tokenHash));
  return row ?? null;
}

/**
 * Markerer invitasjonen som brukt og legger brukeren inn i husstanden, atomisk.
 * Returnerer null hvis invitasjonen ikke finnes, er brukt eller er utløpt – også
 * når to personer prøver samme lenke samtidig.
 */
export async function acceptInvitation(input: {
  tokenHash: string;
  userId: string;
  now: Date;
}): Promise<Membership | null> {
  return db.transaction(async (tx) => {
    const [invitation] = await tx
      .update(invitations)
      .set({ usedAt: input.now, usedByUserId: input.userId })
      .where(
        and(
          eq(invitations.tokenHash, input.tokenHash),
          isNull(invitations.usedAt),
          gt(invitations.expiresAt, input.now),
        ),
      )
      .returning({ householdId: invitations.householdId });
    if (!invitation) return null;

    await tx
      .insert(householdMembers)
      .values({ householdId: invitation.householdId, userId: input.userId });

    const [household] = await tx
      .select({ name: households.name })
      .from(households)
      .where(eq(households.id, invitation.householdId));
    if (!household) throw new Error("Husstanden finnes ikke");

    return {
      householdId: invitation.householdId,
      householdName: household.name,
    };
  });
}
