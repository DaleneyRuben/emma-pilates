import { limitKeepsAnyLink, limitKeepsCurrentLink, limitLogin } from "./request-limit-copy";

// C01t, C01b2g, C01b2h, C01m4, C20l, E-A04b: the limit notices say only what
// the countdown under them does not.
describe("request limit copy", () => {
  it("keeps each notice to what the person needs", () => {
    expect(limitLogin).toBe("Demasiados intentos.");
    expect(limitKeepsAnyLink).toBe(
      "Demasiadas solicitudes. Si ya recibiste un enlace, sigue sirviendo.",
    );
    expect(limitKeepsCurrentLink).toBe(
      "Demasiadas solicitudes. El enlace que ya tienes sigue sirviendo.",
    );
  });
});
