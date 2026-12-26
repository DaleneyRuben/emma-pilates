import type { ReferralsDto, ReferredClientDto } from "@pilates/api-contracts";
import { referralInviteLink } from "@pilates/mobile-core";

/** The invite link a friend opens (walkthrough n.º 13). */
export const inviteLink = referralInviteLink;

// C16g: the system's own share sheet carries the text and the link.
export const shareMessage = (code: string): string =>
  `Únete a Emma Pilates Studio con mi código ${code}. ${inviteLink(code)}`;

/**
 * R22: her free classes of the month are all given, in the two halves a phone
 * sets on a line each. Null while a friend still gets one, which the screen
 * does not say (owner, 2026-12-26), and where an API sends no month.
 */
export function monthLine({
  codeActive = true,
  monthlyFreeClassesGiven: given = 0,
  monthlyInvitesLeft: left,
}: Partial<ReferralsDto>): readonly [string, string] | null {
  if (!codeActive || left !== 0 || given === 0) return null;
  return given === 1
    ? ["Ya regalaste tu clase gratis.", "El próximo mes tienes otra."]
    : [`Ya regalaste tus ${given} clases gratis.`, "El próximo mes tienes más."];
}

/** Whether the host won the class of this friend's first Plan, as the API says it (1.7.0). */
export function wonAClass({
  freeClass,
  invitationStatus,
  inviteReward,
}: ReferredClientDto): boolean {
  // An older API says it only through the purchase.
  if (inviteReward === undefined) return invitationStatus === "bought" && freeClass !== false;
  return inviteReward !== "none";
}
