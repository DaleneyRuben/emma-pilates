import type { ReferralsDto, ReferredClientDto } from "@pilates/api-contracts";
import { referralInviteLink } from "@pilates/mobile-core";

/** The invite link a friend opens (walkthrough n.º 13). */
export const inviteLink = referralInviteLink;

// C16g: the system's own share sheet carries the text and the link.
export const shareMessage = (code: string): string =>
  `Únete a Emma Pilates Studio con mi código ${code}. ${inviteLink(code)}`;

/**
 * R22: how many friends still get a free class this month, in the two halves
 * a phone sets on a line each. Null when there is nothing true to say: an
 * older API sends no month, or the studio gives no class. `studioLimit` is the
 * studio's rule, the only number that counts while she has no Plan.
 */
export function monthLine(
  {
    codeActive = true,
    monthlyFreeClassesGiven: given = 0,
    monthlyInvitesLeft: left,
  }: Partial<ReferralsDto>,
  studioLimit: number | undefined,
): readonly [string, string] | null {
  if (!codeActive) {
    return studioLimit === undefined || studioLimit === 0
      ? null
      : ["Con un plan, tu próxima amiga", "recibe 1 clase gratis."];
  }
  if (left === undefined) return null;
  if (left === 1) return ["Tu próxima amiga", "recibe 1 clase gratis."];
  if (left > 1) return [`Tus próximas ${left} amigas reciben`, "1 clase gratis cada una."];
  if (given === 0) return null;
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
