import { describe, expect, it } from "vitest";
import {
  generateInvitationToken,
  hashInvitationToken,
} from "./invitation-token.server";

describe("invitasjonstoken", () => {
  it("lager unike, URL-trygge tokens og en hash som kan gjenskapes", () => {
    const a = generateInvitationToken();
    const b = generateInvitationToken();

    expect(a.token).not.toBe(b.token);
    expect(a.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(hashInvitationToken(a.token)).toBe(a.tokenHash);
    expect(a.tokenHash).not.toContain(a.token);
  });
});
