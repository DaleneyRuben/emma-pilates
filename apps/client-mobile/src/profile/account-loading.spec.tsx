import { render, within } from "@testing-library/react-native";
import type { ReactElement } from "react";

import { InvoiceLoading, MyInvoicesLoading } from "../invoices/invoices-loading";
import { InviteLoading } from "../payments/payment-loading";
import { CloseAccountLoading, EditProfileLoading, ProfileLoading } from "./profile-loading";

const hidden = { includeHiddenElements: true };

async function loading(element: ReactElement, label: string) {
  const screen = await render(element);
  return within(screen.getByRole("progressbar", { name: label }));
}

// C16l, C17a, C17c2, C18a: each screen loads in its own shape.
describe("account loading shapes", () => {
  it("C16l: the code's card, how it works and a row", async () => {
    const area = await loading(<InviteLoading />, "Cargando invitaciones");

    expect(area.getByTestId("invite-loading-hero")).toHaveStyle({ height: 218 });
    expect(area.getAllByTestId("skeleton-title")).toHaveLength(2);
    expect(area.getAllByTestId("skeleton-row")).toHaveLength(1);
  });

  it("C17a: the billing data card, a title and three rows", async () => {
    const area = await loading(<MyInvoicesLoading />, "Cargando facturas");

    expect(area.getByTestId("skeleton-disc-row")).toBeOnTheScreen();
    expect(area.getByTestId("skeleton-title")).toBeOnTheScreen();
    expect(area.getAllByTestId("skeleton-row")).toHaveLength(3);
  });

  it("C17c2: the page preview, three facts and the button", async () => {
    const area = await loading(<InvoiceLoading />, "Cargando la factura");

    expect(area.getByTestId("invoice-loading-page", hidden)).toHaveStyle({
      height: 198,
      width: 140,
    });
    expect(area.getAllByTestId("invoice-loading-fact", hidden)).toHaveLength(3);
    expect(area.getByTestId("skeleton-button")).toBeOnTheScreen();
  });

  it("C18a: her identity, Editar, the plan's ring, a title and a list", async () => {
    const area = await loading(<ProfileLoading />, "Cargando perfil");

    expect(area.getAllByTestId("skeleton-disc-row")).toHaveLength(2);
    expect(area.getByTestId("profile-loading-edit", hidden)).toHaveStyle({
      height: 44,
      width: 96,
    });
    expect(area.getByTestId("skeleton-title")).toBeOnTheScreen();
    expect(area.getAllByTestId("skeleton-row")).toHaveLength(3);
  });

  it("C22a: the photo card, three fields in a card and the button", async () => {
    const area = await loading(<EditProfileLoading />, "Cargando perfil");

    expect(area.getByTestId("edit-profile-loading-photo", hidden)).toHaveStyle({
      borderRadius: 48,
      height: 96,
      width: 96,
    });
    expect(area.getAllByTestId("skeleton-field")).toHaveLength(3);
    expect(area.getByTestId("skeleton-button")).toBeOnTheScreen();
  });

  it("C24a: the lead, four consequences and the confirmation card", async () => {
    const area = await loading(<CloseAccountLoading />, "Cargando");

    expect(area.getAllByTestId("skeleton-card")).toHaveLength(3);
    expect(area.getAllByTestId("skeleton-disc-row")).toHaveLength(4);
    expect(area.getByTestId("skeleton-field")).toBeOnTheScreen();
    expect(area.queryByTestId("skeleton-row")).toBeNull();
  });
});
