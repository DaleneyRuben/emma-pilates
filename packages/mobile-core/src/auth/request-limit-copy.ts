import type { EmailWait } from "./email-request-log";

// The device or network email limit (ADR-0029, BE-012) names no address, so
// it only says whether a link the person holds keeps working. The countdown
// under each notice says when to try again (C01t, C20l, E-A04b).

/** Sign-in: too many attempts (C01t, E-A03). */
export const limitLogin = "Demasiados intentos.";

/** Sign-in and registration: the server's password line is full (ADR-0120). */
export const passwordLineFull = "Danos unos segundos.";

/** Resend and correction: a link was already sent to this registration. */
export const limitKeepsCurrentLink =
  "Demasiadas solicitudes. El enlace que ya tienes sigue sirviendo.";

/** Registration and recovery: the person may or may not hold a link. */
export const limitKeepsAnyLink =
  "Demasiadas solicitudes. Si ya recibiste un enlace, sigue sirviendo.";

/**
 * Resend (C01c5), under the server's own limit. That limit is the device's or
 * the network's, the same for every address, so it tells nothing about hers.
 */
export const limitKeepsSentLink = "El enlace que te enviamos sigue sirviendo.";

const waitAMinute = "Espera un minuto y vuelve a intentar.";
const waitLonger = "Ya pediste varios correos. Podrás intentarlo más tarde.";

/**
 * The phone's own count (V03-24). It only knows what it asked for, never that
 * an email went out, so it promises no link. Past a minute «un minuto» would
 * not be true.
 */
export const ownWaitCopy = (limit: EmailWait["limit"]): string =>
  limit === "minute" ? waitAMinute : waitLonger;
