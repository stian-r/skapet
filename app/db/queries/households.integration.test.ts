import { describe, expect, it } from "vitest";
import { createTestUser } from "../../../test/factories";
import {
  acceptInvitation,
  createHouseholdWithMember,
  createInvitation,
  findInvitationByTokenHash,
  getMembership,
  listMembers,
} from "./households.server";
import { countUsers, deleteUser } from "./users.server";

const now = new Date("2026-12-10T12:00:00Z");
const nextWeek = new Date("2026-12-17T12:00:00Z");

async function householdWithInvitation(tokenHash = "hash-1") {
  const owner = await createTestUser("Eier");
  const membership = await createHouseholdWithMember({
    name: "Hjemme",
    userId: owner.id,
  });
  await createInvitation({
    householdId: membership.householdId,
    createdByUserId: owner.id,
    tokenHash,
    expiresAt: nextWeek,
  });
  return { owner, membership };
}

describe("husstand", () => {
  it("oppretter husstand med brukeren som medlem", async () => {
    const owner = await createTestUser();
    const created = await createHouseholdWithMember({
      name: "Hjemme",
      userId: owner.id,
    });

    expect(await getMembership(owner.id)).toEqual(created);
    expect(created.householdName).toBe("Hjemme");
  });

  it("gir ingen husstand for en bruker uten medlemskap", async () => {
    const loner = await createTestUser();
    expect(await getMembership(loner.id)).toBeNull();
  });

  it("lister bare medlemmer i egen husstand", async () => {
    const a = await createTestUser("A");
    const b = await createTestUser("B");
    const ha = await createHouseholdWithMember({ name: "A", userId: a.id });
    await createHouseholdWithMember({ name: "B", userId: b.id });

    const members = await listMembers(ha.householdId);
    expect(members.map((m) => m.userId)).toEqual([a.id]);
  });
});

describe("invitasjon", () => {
  it("finner invitasjonen med husstandsnavn", async () => {
    await householdWithInvitation("abc");
    const found = await findInvitationByTokenHash("abc");
    expect(found?.householdName).toBe("Hjemme");
    expect(await findInvitationByTokenHash("finnes-ikke")).toBeNull();
  });

  it("legger ny bruker i husstanden og kan bare brukes én gang", async () => {
    const { membership } = await householdWithInvitation();
    const guest = await createTestUser("Gjest");
    const other = await createTestUser("Annen");

    const accepted = await acceptInvitation({
      tokenHash: "hash-1",
      userId: guest.id,
      now,
    });
    expect(accepted).toEqual(membership);
    expect(await getMembership(guest.id)).toEqual(membership);

    expect(
      await acceptInvitation({ tokenHash: "hash-1", userId: other.id, now }),
    ).toBeNull();
    expect(await getMembership(other.id)).toBeNull();
  });

  it("avviser utløpt invitasjon", async () => {
    await householdWithInvitation();
    const guest = await createTestUser();

    expect(
      await acceptInvitation({
        tokenHash: "hash-1",
        userId: guest.id,
        now: nextWeek,
      }),
    ).toBeNull();
  });

  it("slipper bare inn én når to bruker samme lenke samtidig", async () => {
    await householdWithInvitation();
    const first = await createTestUser();
    const second = await createTestUser();

    const results = await Promise.all([
      acceptInvitation({ tokenHash: "hash-1", userId: first.id, now }),
      acceptInvitation({ tokenHash: "hash-1", userId: second.id, now }),
    ]);
    expect(results.filter(Boolean)).toHaveLength(1);
  });
});

describe("brukere", () => {
  it("teller og sletter brukere, og medlemskapet forsvinner med brukeren", async () => {
    const { owner } = await householdWithInvitation();
    expect(await countUsers()).toBe(1);

    await deleteUser(owner.id);
    expect(await countUsers()).toBe(0);
    expect(await getMembership(owner.id)).toBeNull();
  });
});
