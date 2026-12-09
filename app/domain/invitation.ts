export const INVITATION_TTL_DAYS = 7;

export type InvitationStatus = "valid" | "expired" | "used";

export function invitationExpiresAt(now: Date): Date {
  return new Date(now.getTime() + INVITATION_TTL_DAYS * 24 * 60 * 60 * 1000);
}

export function invitationStatus(
  invitation: { expiresAt: Date; usedAt: Date | null },
  now: Date,
): InvitationStatus {
  if (invitation.usedAt) return "used";
  if (invitation.expiresAt.getTime() <= now.getTime()) return "expired";
  return "valid";
}
