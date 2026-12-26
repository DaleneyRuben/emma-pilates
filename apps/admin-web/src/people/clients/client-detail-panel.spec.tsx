import { findListRow } from "../../test/compact-card";
import type { AdminClientDetailDto } from "@pilates/api-contracts";
import { screen, within } from "@testing-library/react";
import { delay, http } from "msw";
import {
  apiUrl,
  jsonResponse,
  problemResponse,
  server,
  useMockServer,
} from "../../test/msw";
import {
  acquisitionHandler,
  clientPage,
  clientsPath,
  lucia,
  luciaDetail,
} from "../../test/people-fixtures";
import {
  expectClientInitials,
  expectClientPhoto,
  herPhoto,
} from "../../test/client-photo-fixtures";
import { renderAdmin } from "../../test/render-admin";
import { signedInHandlers } from "../../test/session-handlers";
import { useNarrowViewport } from "../../test/viewport";
import { expectLoadingArea } from "../../test/loading-area";

const detailReads: string[] = [];
const handlers = (respond: () => Response) => [
  http.get(apiUrl(clientsPath), () => jsonResponse(clientPage([lucia]))),
  http.get(apiUrl(`${clientsPath}/:clientId`), ({ params }) => {
    detailReads.push(String(params.clientId));
    return respond();
  }),
];

const openLucia = async (role: "region" | "dialog" = "region") => {
  const rendered = renderAdmin("/clientas");
  await rendered.user.click(
    await screen.findByRole("button", { name: "Lucía Fernández" }),
  );
  return {
    ...rendered,
    panel: await screen.findByRole(role, { name: "Lucía Fernández" }),
  };
};

const withPlan = (
  subscription: AdminClientDetailDto["subscription"],
  extra: Partial<AdminClientDetailDto> = {},
): AdminClientDetailDto => ({ ...luciaDetail, subscription, ...extra });

describe("AW22 Detalle de cliente on a desktop browser", () => {
  useMockServer();
  beforeEach(() => {
    detailReads.length = 0;
    server.use(...signedInHandlers(), acquisitionHandler());
  });

  it("FIX-041 heads the file with her photo", async () => {
    server.use(
      http.get(apiUrl(clientsPath), () =>
        jsonResponse(clientPage([{ ...lucia, photo: herPhoto }])),
      ),
      ...handlers(() => jsonResponse({ ...luciaDetail, photo: herPhoto })),
    );
    const { panel } = await openLucia();
    await within(panel).findByText(/^Clienta desde/);
    expectClientPhoto(panel, "Lucía Fernández");
  });

  it("FIX-041 heads the file with her initials when she has no photo", async () => {
    server.use(...handlers(() => jsonResponse(luciaDetail)));
    const { panel } = await openLucia();
    await within(panel).findByText(/^Clienta desde/);
    expectClientInitials(panel, "Lucía Fernández", "LF");
  });

  it("summarizes contact, the current Plan, and referrals read-only, without Credit (PAY-005)", async () => {
    server.use(...handlers(() => jsonResponse(luciaDetail)));
    const { panel } = await openLucia();

    expect(panel).toHaveAttribute("data-presentation", "detail-column");
    expect(
      within(panel).getByRole("heading", { name: "Lucía Fernández" }),
    ).toHaveFocus();
    expect(
      await within(panel).findByText(/^Clienta desde/),
    ).toBeInTheDocument();
    expect(within(panel).getByText("lucia@example.com")).toBeInTheDocument();
    expect(within(panel).getByText("🇧🇴 +591 70011001")).toBeInTheDocument();
    expect(within(panel).getByText("Paquete de 8 clases")).toBeInTheDocument();
    expect(within(panel).getByText("Por vencer")).toBeInTheDocument();
    expect(
      within(panel).getByText("Vigencia mar 1 sept – mié 30 sept"),
    ).toBeInTheDocument();
    expect(within(panel).getByRole("img", { name: "5 de 8" })).toBeVisible();
    expect(within(panel).queryByText("Crédito")).not.toBeInTheDocument();
    expect(within(panel).queryByText("Bs 1.050,00")).not.toBeInTheDocument();
    expect(
      within(panel).queryByText("Clases extra: 1 · Regalo de bienvenida"),
    ).not.toBeInTheDocument();
    expect(within(panel).getByText("3")).toBeInTheDocument();
    expect(within(panel).getByText("LUCIA25")).toBeInTheDocument();
    expect(within(panel).queryByRole("textbox")).not.toBeInTheDocument();
    expect(
      within(panel).queryByRole("button", { name: "Guardar" }),
    ).not.toBeInTheDocument();
    expect(detailReads).toEqual([lucia.id]);
  });

  it("shows the gift class with its origin on the Client summary", async () => {
    server.use(
      ...handlers(() =>
        jsonResponse(
          withPlan({
            status: "active",
            subscription: {
              ...luciaDetail.subscription.subscription!,
              extraClassesLine: "Clases extra: 1 · Regalo de bienvenida",
            },
          }),
        ),
      ),
    );
    const { panel } = await openLucia();

    expect(
      await within(panel).findByText("Clases extra: 1 · Regalo de bienvenida"),
    ).toBeInTheDocument();
  });

  it("says it is loading while the summary is on its way", async () => {
    // The first matching handler of one server.use call answers.
    server.use(
      http.get(apiUrl(`${clientsPath}/:clientId`), async () => {
        await delay("infinite");
        return jsonResponse(luciaDetail);
      }),
      ...handlers(() => jsonResponse(luciaDetail)),
    );
    const { panel } = await openLucia();

    expectLoadingArea("Cargando la ficha…", within(panel));
  });

  it("collapses the Plan to the last expiry when none is active", async () => {
    server.use(
      ...handlers(() =>
        jsonResponse(
          withPlan(
            {
              status: "expired",
              subscription: {
                ...luciaDetail.subscription.subscription!,
                remainingClassAllowance: 0,
                endsOn: "2026-06-30",
              },
            },
            { creditAvailableCentavos: 0, referredClientCount: 0, phone: null },
          ),
        ),
      ),
    );
    const { panel } = await openLucia();

    expect(await within(panel).findByText("Sin plan activo")).toBeVisible();
    expect(within(panel).getByText("Plan vencido")).toBeInTheDocument();
    expect(
      within(panel).getByText("Último plan vencido el mar 30 jun."),
    ).toBeInTheDocument();
    expect(within(panel).queryByText(/de 8/)).not.toBeInTheDocument();
    expect(within(panel).getByText("Ninguna todavía")).toBeInTheDocument();
    expect(within(panel).getByText("Sin teléfono")).toBeInTheDocument();
  });

  it("says plainly when the Client never had a Plan", async () => {
    server.use(
      ...handlers(() =>
        jsonResponse(withPlan({ status: "none", subscription: null })),
      ),
    );
    const { panel } = await openLucia();

    expect(await within(panel).findByText("Sin plan activo")).toBeVisible();
    expect(within(panel).queryByText("Plan vencido")).not.toBeInTheDocument();
    expect(within(panel).queryByText(/Último plan/)).not.toBeInTheDocument();
  });

  it("offers no «Cerrar cuenta» on a deactivated account (AW22)", async () => {
    server.use(
      ...handlers(() =>
        jsonResponse(
          withPlan(luciaDetail.subscription, { accountStatus: "disabled" }),
        ),
      ),
    );
    const { panel } = await openLucia();

    expect(
      await within(panel).findByText("Cuenta desactivada."),
    ).toBeInTheDocument();
    expect(
      within(panel).queryByRole("button", { name: "Cerrar cuenta" }),
    ).not.toBeInTheDocument();
  });

  it("draws no empty Acciones on a deactivated account without a Plan", async () => {
    server.use(
      ...handlers(() =>
        jsonResponse({
          ...withPlan({ status: "none", subscription: null }),
          accountStatus: "disabled",
        }),
      ),
    );
    const { panel } = await openLucia();

    expect(
      await within(panel).findByText("Cuenta desactivada."),
    ).toBeInTheDocument();
    expect(
      within(panel).queryByRole("region", { name: "Acciones" }),
    ).not.toBeInTheDocument();
  });

  it("says when the Client no longer exists and when the summary cannot load", async () => {
    server.use(...handlers(() => problemResponse(404, "client_not_found")));
    const { panel, user } = await openLucia();
    expect(
      await within(panel).findByText("Esta clienta ya no existe."),
    ).toBeInTheDocument();
    // RW-clientas-ficha-no-existe: no tabs that would not answer either.
    expect(within(panel).queryByRole("tablist")).not.toBeInTheDocument();

    await user.click(within(panel).getByRole("button", { name: "Cerrar" }));
    server.use(...handlers(() => problemResponse(500, "unexpected_error")));
    await user.click(screen.getByRole("button", { name: "Lucía Fernández" }));
    const again = await screen.findByRole("region", {
      name: "Lucía Fernández",
    });
    expect(
      await within(again).findByText(
        "No pudimos cargar la ficha de la clienta.",
        {},
        { timeout: 5_000 },
      ),
    ).toBeInTheDocument();
    expect(
      within(again).getByRole("button", { name: "Reintentar" }),
    ).toBeEnabled();
  });
});

// 345 (P1): on a wide window the file is a column, not a dialog.
describe("the file beside the list", () => {
  useMockServer();
  beforeEach(() =>
    server.use(
      ...signedInHandlers(),
      acquisitionHandler(),
      ...handlers(() => jsonResponse(luciaDetail)),
    ),
  );

  it("turns the table into rows, fills hers, and keeps the list usable", async () => {
    await openLucia();

    expect(screen.queryByRole("columnheader")).not.toBeInTheDocument();
    expect(await findListRow("Lucía Fernández")).toHaveAttribute(
      "aria-current",
      "true",
    );
    expect(screen.getByRole("searchbox")).toBeEnabled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it.each(["Esc", "×"])(
    "closes with %s and goes back to her row",
    async (how) => {
      const { panel, user } = await openLucia();
      await within(panel).findByText("LUCIA25");

      if (how === "Esc") await user.keyboard("{Escape}");
      else
        await user.click(within(panel).getByRole("button", { name: "Cerrar" }));

      expect(panel).not.toBeInTheDocument();
      expect(screen.getAllByRole("columnheader").length).toBeGreaterThan(0);
      expect(
        screen.getByRole("button", { name: "Lucía Fernández" }),
      ).toHaveFocus();
    },
  );

  it("stays open when Esc closes a dialog opened from it", async () => {
    const { panel, user } = await openLucia();
    await user.click(
      await within(panel).findByRole("button", { name: "Cerrar cuenta" }),
    );
    await screen.findByRole("alertdialog");
    await user.keyboard("{Escape}");

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(panel).toBeInTheDocument();
  });
});

describe("AW22 Detalle de cliente on a narrow browser", () => {
  useMockServer();
  useNarrowViewport();
  beforeEach(() => server.use(...signedInHandlers(), acquisitionHandler()));

  it("fills the screen with the same summary", async () => {
    server.use(...handlers(() => jsonResponse(luciaDetail)));
    const { panel } = await openLucia("dialog");

    expect(panel).toHaveAttribute("data-presentation", "full-screen");
    expect(
      await within(panel).findByRole("img", { name: "5 de 8" }),
    ).toBeVisible();
  });
});
