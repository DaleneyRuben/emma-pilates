import { screen, within } from "@testing-library/react";
import { http } from "msw";
import {
  detergent,
  paper,
  suppliesPath,
  supplyPage,
} from "../../test/back-office-fixtures";
import { apiUrl, jsonResponse, server, useMockServer } from "../../test/msw";
import { renderAdmin } from "../../test/render-admin";
import { signedInHandlers } from "../../test/session-handlers";

describe("the open movement panel", () => {
  useMockServer();
  beforeEach(() => {
    server.use(...signedInHandlers());
    server.use(
      http.get(apiUrl(suppliesPath), () =>
        jsonResponse(supplyPage([detergent, paper])),
      ),
    );
  });

  // Test 182 A: «Retiro» opens the panel with that Supply already chosen.
  it("moves the open panel to the Supply just pressed, with no quantity", async () => {
    const { user } = renderAdmin("/estudio/insumos");
    await user.click(
      await screen.findByRole("button", {
        name: "Registrar retiro de Detergente",
      }),
    );
    const panel = () =>
      screen.findByRole("region", { name: "Registrar retiro" });
    await user.type(
      within(await panel()).getByLabelText("Cantidad retirada"),
      "4",
    );
    await user.click(
      screen.getByRole("button", {
        name: "Registrar retiro de Papel higiénico",
      }),
    );

    expect(within(await panel()).getByLabelText("Insumo")).toHaveValue(
      paper.id,
    );
    expect(
      within(await panel()).getByLabelText("Cantidad retirada"),
    ).toHaveValue("");
  });
});
