import { screen, within } from "@testing-library/react";
import { http } from "msw";
import { apiUrl, server, useMockServer } from "../test/msw";
import { paymentsPath, pendingBadgeHandler } from "../test/payment-fixtures";
import { renderAdmin } from "../test/render-admin";
import {
  coordinatorHandlers,
  signedInHandlers,
} from "../test/session-handlers";

const oneReceipt =
  "Hay un comprobante nuevo de un pago que no había llegado. Revísalo en la app Emma Pilates Staff.";

const waiting = async () =>
  within(await screen.findByRole("region", { name: "Por resolver" }));

// List 19, follow-up 393: the new receipt of an observed Payment waits only
// in the Staff app, so Inicio and the menu say so to the Administrator.
describe("Inicio with a new receipt that waits in the Staff app", () => {
  useMockServer();

  it("takes the place of «Todo al día» and counts beside «Dinero»", async () => {
    server.use(pendingBadgeHandler(0, 1), ...signedInHandlers());
    renderAdmin("/");

    const pending = await waiting();
    expect(pending.getByText(oneReceipt)).toBeVisible();
    expect(pending.queryByText(/Todo al día/)).toBeNull();
    expect(pending.queryByRole("link")).toBeNull();
    expect(
      screen.getByRole("link", { name: "Dinero, 1 por revisar" }),
    ).toBeVisible();
    // The web cannot review it, so the money card does not count it.
    expect(screen.queryByText(/QR por revisar/)).toBeNull();
  });

  it("goes above the tiles of what else waits, whose count leaves it out", async () => {
    server.use(pendingBadgeHandler(3, 2), ...signedInHandlers());
    renderAdmin("/");

    const pending = await waiting();
    const notice = pending.getByText(
      "Hay 2 comprobantes nuevos de pagos que no habían llegado. Revísalos en la app Emma Pilates Staff.",
    );
    const tile = pending.getByRole("link", { name: /^3 Pagos por revisar/ });
    expect(
      notice.compareDocumentPosition(tile) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Dinero, 5 por revisar" }),
    ).toBeVisible();
  });

  it("is never read for the Coordinator, who sees no money", async () => {
    let read = false;
    server.use(
      http.get(apiUrl(paymentsPath), () => {
        read = true;
        return undefined;
      }),
      ...coordinatorHandlers(),
    );
    renderAdmin("/");

    const pending = await waiting();
    expect(pending.getByText(/Todo al día/)).toBeVisible();
    expect(pending.queryByText(oneReceipt)).toBeNull();
    expect(read).toBe(false);
  });
});
