import type { AdminClientDetailDto } from "@pilates/api-contracts";
import { screen, within } from "@testing-library/react";
import { http } from "msw";
import { apiUrl, jsonResponse, server, useMockServer } from "../../test/msw";
import {
  acquisitionHandler,
  clientPage,
  clientsPath,
  lucia,
  luciaDetail,
} from "../../test/people-fixtures";
import { renderAdmin } from "../../test/render-admin";
import {
  coordinatorHandlers,
  signedInHandlers,
} from "../../test/session-handlers";

const showing = (detail: AdminClientDetailDto) => [
  http.get(apiUrl(clientsPath), () => jsonResponse(clientPage([lucia]))),
  http.get(apiUrl(`${clientsPath}/:clientId`), () => jsonResponse(detail)),
  acquisitionHandler(),
];

const openLucia = async () => {
  const rendered = renderAdmin("/clientas");
  await rendered.user.click(
    await screen.findByRole("button", { name: "Lucía Fernández" }),
  );
  const panel = await screen.findByRole("region", { name: "Lucía Fernández" });
  await within(panel).findByText("LUCIA25");
  return { ...rendered, panel };
};

const actionNames = (panel: HTMLElement) =>
  within(within(panel).getByRole("region", { name: "Acciones" }))
    .getAllByRole("button")
    .map((button) => button.textContent);

// FIX-091 W7 B: the file's actions sit together at the end of Resumen, with
// «Editar perfil» among them (345).
describe("W7 the Client file's actions at the end", () => {
  useMockServer();

  it("lists the Administrator's actions after the summary blocks", async () => {
    server.use(...signedInHandlers(), ...showing(luciaDetail));
    const { panel } = await openLucia();

    expect(actionNames(panel)).toEqual([
      "Devolver una clase",
      "Editar perfil",
      "Cerrar cuenta",
    ]);
    const tabPanel = within(panel).getByRole("tabpanel");
    const actions = within(panel).getByRole("region", { name: "Acciones" });
    const referrals = within(panel).getByText("LUCIA25");
    expect(
      referrals.compareDocumentPosition(actions) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(tabPanel).toContainElement(actions);
    const footerButtons = within(panel)
      .getAllByRole("button")
      .filter((button) => !tabPanel.contains(button))
      .map((button) => button.textContent)
      .filter(
        (name) =>
          // The close icon has no text.
          name !== "" &&
          !["Resumen", "Reservas", "Pagos", "Evaluaciones"].includes(
            name ?? "",
          ),
      );
    expect(footerButtons).toEqual([]);
  });

  it("offers no returned class without an active Plan", async () => {
    server.use(
      ...signedInHandlers(),
      ...showing({
        ...luciaDetail,
        subscription: { status: "none", subscription: null },
      }),
    );
    const { panel } = await openLucia();

    expect(actionNames(panel)).toEqual(["Editar perfil", "Cerrar cuenta"]);
  });

  it("leaves the Coordinator only «Editar perfil»", async () => {
    server.use(...coordinatorHandlers(), ...showing(luciaDetail));
    const { panel } = await openLucia();

    expect(actionNames(panel)).toEqual(["Editar perfil"]);
  });

  it("names the approved Freeze's days on the Plan", async () => {
    server.use(
      ...signedInHandlers(),
      ...showing({
        ...luciaDetail,
        subscription: {
          ...luciaDetail.subscription,
          freeze: {
            id: "f0000000-0000-5000-8000-000000000001",
            state: "approved",
            startsOn: "2026-09-20",
            endsOn: "2026-09-22",
          },
        },
      }),
    );
    const { panel } = await openLucia();

    const row = within(panel)
      .getByText("Congelado", { selector: "p *" })
      .closest("p")!;
    expect(row).toHaveTextContent(
      "Congelado del dom 20 al mar 22 sept. Vence ahora el",
    );
  });
});
