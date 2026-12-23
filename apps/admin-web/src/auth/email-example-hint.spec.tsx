import { screen } from "@testing-library/react";
import { renderAdmin } from "../test/render-admin";
import { server, useMockServer } from "../test/msw";
import { signedOutHandlers } from "../test/session-handlers";

// Follow-up 345 (344j): the example is inside the empty field, in italic.
describe("the email example on the web sign-in pages", () => {
  useMockServer();
  beforeEach(() => server.use(...signedOutHandlers()));

  it.each(["/iniciar-sesion", "/recuperar-contrasena"])(
    "gives the example inside the empty field on %s",
    async (path) => {
      renderAdmin(path);

      const email = await screen.findByLabelText("Correo electrónico");
      expect(email).toHaveAttribute("placeholder", "Ej.: tu@correo.com");
    },
  );
});
