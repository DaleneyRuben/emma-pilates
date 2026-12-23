import { screen } from "@testing-library/react";
import { http } from "msw";
import {
  activeBranchesHandler,
  branchesPath,
} from "../../test/booking-handlers";
import { apiUrl, problemResponse, server, useMockServer } from "../../test/msw";
import { emptyPageHandlers } from "../../test/page-handlers";
import { renderAdmin } from "../../test/render-admin";
import { signedInHandlers } from "../../test/session-handlers";

describe("a Branch-scoped page whose Branches could not be read", () => {
  useMockServer();

  it.each([
    ["/horario", "Horario"],
    ["/dinero/gastos", "Gastos"],
  ])(
    "says so and tries again, never that there are none (%s)",
    async (path, title) => {
      server.use(...signedInHandlers(), ...emptyPageHandlers());
      server.use(
        http.get(apiUrl(branchesPath), () =>
          problemResponse(400, "unexpected_error"),
        ),
      );
      const { user } = renderAdmin(path);

      await screen.findByRole("heading", { level: 1, name: title });
      expect(
        await screen.findByText("No pudimos cargar las sucursales."),
      ).toBeInTheDocument();
      expect(screen.queryByText(/no hay sucursales activas/)).toBeNull();

      server.use(activeBranchesHandler());
      await user.click(screen.getByRole("button", { name: "Reintentar" }));
      expect(
        await screen.findByRole("button", { name: "Sucursal Centro" }),
      ).toBeInTheDocument();
      expect(
        screen.queryByText("No pudimos cargar las sucursales."),
      ).not.toBeInTheDocument();
    },
  );
});
