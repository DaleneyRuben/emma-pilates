import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import {
  equipmentHandlers,
  equipmentStocksPath,
  flatBall,
} from "../../test/equipment-fixtures";
import { typeDetail } from "../../test/equipment-table";
import { apiUrl, jsonResponse, server, useMockServer } from "../../test/msw";
import { renderAdmin } from "../../test/render-admin";
import { signedInHandlers } from "../../test/session-handlers";

describe("a damage report sent again after a lost answer", () => {
  useMockServer();

  it("carries the same key until what it says changes", async () => {
    const keys: (string | null)[] = [];
    server.use(
      ...signedInHandlers(),
      ...equipmentHandlers(),
      http.post(apiUrl(`${equipmentStocksPath}/damage`), ({ request }) => {
        keys.push(request.headers.get("idempotency-key"));
        return keys.length < 3
          ? HttpResponse.error()
          : jsonResponse(flatBall, 201);
      }),
    );
    const { user } = renderAdmin("/estudio/equipos");
    await user.click(
      within(await typeDetail(user, "Balones")).getByRole("button", {
        name: "Registrar daño",
      }),
    );
    const panel = await screen.findByRole("region", {
      name: "Registrar daño · Balones",
    });
    const send = async (times: number) => {
      await user.click(
        within(panel).getByRole("button", { name: "Registrar daño" }),
      );
      await waitFor(() => expect(keys).toHaveLength(times));
      if (times < 3) await within(panel).findByRole("alert");
    };
    await user.type(within(panel).getByLabelText("¿Qué pasó?"), "Se pinchó");
    await send(1);
    await send(2);
    await user.type(within(panel).getByLabelText("¿Qué pasó?"), " otro");
    await send(3);

    expect(keys[0]).toMatch(/^[0-9a-f-]{36}$/);
    expect(keys[1]).toBe(keys[0]);
    expect(keys[2]).not.toBe(keys[0]);
  });
});
