import { render } from "@testing-library/react-native";
import type { ReferredClientDto } from "@pilates/api-contracts";
import { textVariants } from "@pilates/mobile-core";

import { SoleNutritionist } from "./evaluations/evaluation-slot-picker";
import { InvoiceRow } from "./payments/invoice-row";
import { ReceiptRow } from "./payments/receipt-row";
import { ReferredList } from "./payments/referral-parts";
import { ClientAvatar } from "./profile/client-avatar";
import { ancestorBackgrounds } from "./test-support";

const hidden = { includeHiddenElements: true };
const rubor = "#E7CCBF";
const initialsCircle = { backgroundColor: "#93615D" };

// FIX-089 (palette B): no tinted disc behind an icon, and every initials
// circle is Palo de rosa with Crema initials, like the shared PersonAvatar.
describe("Client icons and initials in palette B", () => {
  it("draws the invoice row's document icon without a Rubor disc", async () => {
    const screen = await render(
      <InvoiceRow
        invoiceData={null}
        onEdit={jest.fn()}
        onToggle={jest.fn()}
        skipped={false}
        wantsInvoice={false}
      />,
    );

    expect(ancestorBackgrounds(screen.getByTestId("glyph-document", hidden))).not.toContain(rubor);
  });

  it("draws the receipt row's upload icon plain", async () => {
    const screen = await render(
      <ReceiptRow onAttach={jest.fn()} onRemove={jest.fn()} receipt={{ status: "empty" }} />,
    );

    expect(ancestorBackgrounds(screen.getByTestId("glyph-upload", hidden))).not.toContain(rubor);
  });

  it("draws an invited friend's initial on a rosa profundo disc", async () => {
    const referred = {
      createdAt: "2026-11-01T12:00:00.000Z",
      invitationStatus: "registered",
      referredClientId: "client-2",
      referredName: "Carla M.",
      state: "pending",
    } as ReferredClientDto;
    const screen = await render(<ReferredList referred={[referred]} />);

    // Redesign C16s (decision 2): her friend's initial, white compacto-600 on 600.
    const initial = screen.getByText("C", hidden);
    expect(initial).toHaveStyle({ color: "#FFFBFB", ...textVariants["compacto-600"] });
    expect(ancestorBackgrounds(initial)[0]).toBe("#93615D");
  });

  it("draws the Client's own initials on a Palo de rosa circle", async () => {
    const screen = await render(<ClientAvatar name="Carla Méndez" photoUri={null} size={44} />);

    // Follow-up 285: initials on a 44 pt disc or larger are `destacado`.
    const initials = screen.getByText("CM");
    expect(initials).toHaveStyle({ color: "#FFFBFB", ...textVariants.destacado });
    expect(ancestorBackgrounds(initials)[0]).toBe(initialsCircle.backgroundColor);
  });

  it("draws the Nutritionist's initials on a rosa profundo circle", async () => {
    const slot = {
      bookable: true,
      branchId: "branch-1",
      branchName: "Centro",
      durationMinutes: 45,
      endsAt: "2026-12-01T13:45:00.000Z",
      id: "slot-1",
      included: true,
      nutritionistName: "Gabriela Flores",
      priceCentavos: 0,
      startsAt: "2026-12-01T13:00:00.000Z",
    };
    const screen = await render(
      <SoleNutritionist days={[{ date: "2026-12-01", slots: [slot] }]} />,
    );

    const initials = screen.getByText("GF");
    expect(initials).toHaveStyle({ color: "#FFFBFB" });
    expect(ancestorBackgrounds(initials)[0]).toBe(initialsCircle.backgroundColor);
  });
});
