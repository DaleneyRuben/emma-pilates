import type { FirstClassItemDto } from "@pilates/api-contracts";
import { screen, within } from "@testing-library/react";
import { http } from "msw";
import {
  firstClassList,
  firstClassPath,
} from "../../test/first-class-fixtures";
import { contactAlertsCount } from "../../test/home-fixtures";
import { apiUrl, problemResponse, server, useMockServer } from "../../test/msw";
import { renderAdmin } from "../../test/render-admin";
import {
  coordinatorHandlers,
  signedInHandlers,
} from "../../test/session-handlers";

const abril: FirstClassItemDto = {
  clientId: "c1000000-0000-5000-8000-000000000031",
  name: "Abril Salinas",
  photo: null,
  phone: "+591 70000031",
  attended: false,
  origin: "guest",
  hostName: "Mariana Quiroga",
  startsAt: "2026-11-26T14:00:00.000Z",
  classTypeName: "Reformer",
  trainerName: "Daniela Ortiz",
};
const noelia: FirstClassItemDto = {
  ...abril,
  clientId: "c1000000-0000-5000-8000-000000000034",
  name: "Noelia Franco",
  phone: null,
  attended: true,
  origin: "single_class",
  hostName: null,
  startsAt: "2026-11-21T14:00:00.000Z",
  classTypeName: "Mat",
  trainerName: "Lorena Choque",
};
const month = { came: 6, bought: 4, withoutPlan: 2 };

const rowOf = async (name: string) =>
  (await screen.findByText(name)).closest("tr") as HTMLElement;

const openList = async () => {
  const rendered = renderAdmin("/clientas/para-contactar");
  await rendered.user.click(
    await screen.findByRole("button", { name: /^Primera clase/ }),
  );
  return rendered;
};

describe("«Primera clase» in Para contactar", () => {
  useMockServer();
  beforeEach(() => {
    server.use(...signedInHandlers());
  });

  it("opens from its chip with the month and both groups", async () => {
    server.use(firstClassList([abril, noelia], month));
    await openList();

    expect(
      await screen.findByRole("button", { name: "Primera clase · 2" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("2 personas nuevas")).toBeVisible();
    expect(
      screen.getByRole("heading", { name: /^Primeras clases de / }),
    ).toBeVisible();
    for (const [label, figure] of [
      ["Vinieron", "6"],
      ["Compraron", "4"],
      ["Sin plan", "2"],
    ] as const) {
      expect(
        within(screen.getByRole("region", { name: label })).getByText(figure),
      ).toBeVisible();
    }
    expect(
      screen.getByRole("heading", { name: "Faltaron a su primera clase · 1" }),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", {
        name: "Vinieron y no compraron un plan · 1",
      }),
    ).toBeVisible();
    expect(
      screen.getByText(
        "Salen de la lista cuando las contactas o compran un plan.",
      ),
    ).toBeVisible();
  });

  it("says where she came from and opens WhatsApp with the message", async () => {
    server.use(firstClassList([abril, noelia], month));
    await openList();

    const missed = await rowOf("Abril Salinas");
    expect(
      within(missed).getByText(
        "Invitada de Mariana Quiroga · Reformer con Daniela Ortiz, jue 26 nov",
      ),
    ).toBeVisible();
    expect(
      within(missed).getByRole("link", { name: "Abrir WhatsApp" }),
    ).toHaveAttribute(
      "href",
      expect.stringContaining("https://wa.me/59170000031?text=Hola%2C%20Abril"),
    );
    const came = await rowOf("Noelia Franco");
    expect(
      within(came).getByText(
        "Clase suelta · Mat con Lorena Choque, sáb 21 nov",
      ),
    ).toBeVisible();
    expect(within(came).getByText("Sin teléfono")).toBeVisible();
    expect(within(came).queryByRole("link")).toBeNull();
  });

  it("keeps the month when nobody waits", async () => {
    server.use(firstClassList([], month));
    await openList();

    expect(
      await screen.findByText("Nadie para contactar por ahora."),
    ).toBeVisible();
    expect(
      screen.getByText(
        "Aquí aparece quien faltó a su primera clase o vino y no compró un plan.",
      ),
    ).toBeVisible();
    expect(screen.getByText("0 personas nuevas")).toBeVisible();
    expect(screen.getByRole("region", { name: "Vinieron" })).toBeVisible();
    expect(screen.queryByText(/^Salen de la lista/)).toBeNull();
  });

  it("offers to try again when the list does not load", async () => {
    server.use(
      http.get(apiUrl(firstClassPath), () =>
        problemResponse(503, "service_unavailable"),
      ),
    );
    await openList();

    expect(
      await screen.findByText("No pudimos cargar la lista."),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Reintentar" })).toBeVisible();
  });

  it("adds the three lists in the menu, for the Coordinator too", async () => {
    server.use(...coordinatorHandlers());
    server.use(contactAlertsCount(5), firstClassList([abril, noelia], month));
    renderAdmin("/clientas/para-contactar");

    expect(
      await screen.findByRole("link", {
        name: "Para contactar, 7 para contactar",
      }),
    ).toBeVisible();
  });
});
