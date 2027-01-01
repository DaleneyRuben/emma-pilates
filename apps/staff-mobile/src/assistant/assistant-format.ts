import { isCompletePhone, phoneWithFlag } from "@pilates/mobile-core";

export function describeClasses(count: number): string {
  return count === 1 ? "1 clase" : `${count} clases`;
}

/**
 * Audit SG-16 (E-S03, E-C02): the search results' and the file's two quiet lines, the phone
 * (or «Celular incompleto» when its digits fit no mobile, walkthrough findings
 * 95 and 109) over the email; the email alone without a phone.
 */
export function contactLines(
  phone: string | null | undefined,
  email: string,
): [string] | [string, string] {
  if (!phone?.trim()) return [email];
  return [isCompletePhone(phone) ? phoneWithFlag(phone) : "Celular incompleto", email];
}

// S06 «Reenvío limitado» (E-C06e, C07c, C12g): the recipient lane is full.
export const limitedEmailMessage = "Ya enviamos un correo a esa dirección hace poco.";

// Follow-up 78: the signed-in staff Account's own email budget is full (BE-013).
export const accountEmailLimitCode = "staff_email_throttled";
export const accountEmailLimitMessage = "Enviaste muchos correos en poco tiempo.";

/** The re-send notice for whichever email lane is full, as S06's cards draw it. */
export const resendLimitNotice = (accountLimited: boolean) =>
  accountLimited
    ? { message: accountEmailLimitMessage, waitLabel: "Podrás enviarlo en" }
    : { message: limitedEmailMessage, waitLabel: "Podrás reenviarlo en" };
