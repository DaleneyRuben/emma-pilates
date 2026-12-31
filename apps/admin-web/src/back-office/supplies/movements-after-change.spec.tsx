import { screen, within } from "@testing-library/react";
import { http } from "msw";
import {
  detergent,
  suppliesPath,
  supplyPage,
  withdrawalPage,
  withdrawalRow,
  withdrawalsPath,
} from "../../test/back-office-fixtures";
import { apiUrl, jsonResponse, server, useMockServer } from "../../test/msw";
import { renderAdmin } from "../../test/render-admin";
import { signedInHandlers } from "../../test/session-handlers";

describe("Insumos and its movements", () => {
  useMockServer();
  beforeEach(() => {
    server.use(...signedInHandlers());
    server.use(
      http.get(apiUrl(suppliesPath), () =>
        jsonResponse(supplyPage([detergent])),
      ),
    );
  });

  // Movimientos lists what was just recorded, without waiting or reloading.
  it.each([
    ["withdrawals", "Registrar retiro", "Cantidad retirada", "Retiro"],
    ["restocks", "Registrar reposición", "Cantidad repuesta", "Reposición"],
  ] as const)(
    "shows one of the %s in Movimientos at once",
    async (path, action, quantityLabel, cell) => {
      const rows: ReturnType<typeof withdrawalRow>[] = [];
      server.use(
        http.get(apiUrl(withdrawalsPath), () =>
          jsonResponse(withdrawalPage([...rows])),
        ),
        http.post(
          apiUrl(`${suppliesPath}/${detergent.id}/${path}`),
          async ({ request }) => {
            const { quantity } = (await request.json()) as { quantity: number };
            const recordedAt = new Date().toISOString();
            rows.push(
              withdrawalRow("09", detergent, quantity, recordedAt, {
                kind: path === "restocks" ? "restock" : "withdrawal",
              }),
            );
            return jsonResponse(
              {
                id: "6b000000-0000-5000-8000-000000000001",
                supplyId: detergent.id,
                quantity,
                recordedAt,
                quantityOnHand: 20,
              },
              201,
            );
          },
        ),
      );
      const { user } = renderAdmin("/estudio/insumos/retiros");
      await screen.findByText(/Sin movimientos/);
      await user.click(screen.getByRole("link", { name: "Stock" }));
      await user.click(
        await screen.findByRole("button", { name: `${action} de Detergente` }),
      );
      const panel = await screen.findByRole("region", { name: action });
      await user.type(within(panel).getByLabelText(quantityLabel), "8");
      await user.click(
        within(panel).getByRole("button", { name: "Registrar" }),
      );
      await screen.findByText(/registrad[ao]:/);
      await user.click(screen.getByRole("link", { name: "Movimientos" }));

      expect(await screen.findByRole("cell", { name: cell })).toBeVisible();
    },
    30_000,
  );
});
