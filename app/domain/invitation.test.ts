import { describe, expect, it } from "vitest";
import { invitationExpiresAt, invitationStatus } from "./invitation";

const now = new Date("2026-12-10T12:00:00Z");

describe("invitationExpiresAt", () => {
  it("gir en invitasjon som varer i sju dager", () => {
    expect(invitationExpiresAt(now)).toEqual(new Date("2026-12-17T12:00:00Z"));
  });
});

describe("invitationStatus", () => {
  it("er gyldig før utløp når den ikke er brukt", () => {
    expect(
      invitationStatus(
        { expiresAt: invitationExpiresAt(now), usedAt: null },
        now,
      ),
    ).toBe("valid");
  });

  it("er utløpt nøyaktig på utløpstidspunktet", () => {
    expect(invitationStatus({ expiresAt: now, usedAt: null }, now)).toBe(
      "expired",
    );
  });

  it("er brukt selv om den også er utløpt", () => {
    expect(
      invitationStatus(
        { expiresAt: new Date("2026-12-01T00:00:00Z"), usedAt: now },
        now,
      ),
    ).toBe("used");
  });
});
