// The device or network email limit (ADR-0029, BE-012) names no address, so
// it only says whether a link the person holds keeps working. The countdown
// under each notice says when to try again (C01t, C20l, E-A04b).

/** Sign-in: too many attempts (C01t, E-A03). */
export const limitLogin = "Demasiados intentos.";

/** Resend and correction: a link was already sent to this registration. */
export const limitKeepsCurrentLink =
  "Demasiadas solicitudes. El enlace que ya tienes sigue sirviendo.";

/** Registration and recovery: the person may or may not hold a link. */
export const limitKeepsAnyLink =
  "Demasiadas solicitudes. Si ya recibiste un enlace, sigue sirviendo.";
