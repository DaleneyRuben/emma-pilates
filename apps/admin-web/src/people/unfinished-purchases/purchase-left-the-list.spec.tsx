import { screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import {
  apiUrl,
  jsonResponse,
  problemResponse,
  server,
  useMockServer,
} from "../../test/msw";
import { renderAdmin } from "../../test/render-admin";
import { signedInHandlers } from "../../test/session-handlers";
import { unfinishedPurchasesPath } from "../../test/unfinished-purchase-fixtures";

const purchase = (last: string, name: string) => ({
  purchaseIntentId: `d1000000-0000-5000-8000-00000000000${last}`,
  clientId: `c1000000-0000-5000-8000-00000000001${last}`,
  name,
  photo: null,
  phone: "+591 70000021",
  classAllowance: 12,
  amountDueCentavos: 69_700,
  hasReceipt: true,
  expiresAt: new Date(Date.now() + 5 * 3_600_000).toISOString(),
  open: true,
  contactable: true,
  holdsFounderPlace: false,
});
const brenda = purchase("1", "Brenda Aliaga");
const jimena = purchase("3", "Jimena Soria");

// Booking ADR-0020: she leaves the list when she sends her receipt or her
// purchase is closed, so marking her again can never work.
describe("marking somebody who already left «Compras sin terminar»", () => {
  useMockServer();
  beforeEach(() => server.use(...signedInHandlers()));

  it.each(["purchase_intent_not_open", "purchase_intent_not_found"])(
    "says she left the list, and reads it again, after %s",
    async (code) => {
      let items = [brenda, jimena];
      server.use(
        http.get(apiUrl(unfinishedPurchasesPath), () =>
          jsonResponse({ items, totalItems: items.length }),
        ),
        http.post(
          apiUrl(
            `${unfinishedPurchasesPath}/${brenda.purchaseIntentId}/contacted`,
          ),
          () => {
            items = [jimena];
            return problemResponse(
              code === "purchase_intent_not_open" ? 409 : 404,
              code,
            );
          },
        ),
      );
      const { user } = renderAdmin("/clientas/para-contactar");
      await user.click(
        await screen.findByRole("button", { name: /^Compras sin terminar/ }),
      );
      const row = (await screen.findByText("Brenda Aliaga")).closest("tr")!;
      await user.click(
        within(row).getByRole("button", {
          name: "Contactada",
        }),
      );

      expect(await screen.findByText("Ya no está en la lista.")).toBeVisible();
      expect(screen.queryByText(/No pudimos marcar/)).toBeNull();
      await waitFor(() =>
        expect(screen.queryByText("Brenda Aliaga")).not.toBeInTheDocument(),
      );
    },
  );
});
