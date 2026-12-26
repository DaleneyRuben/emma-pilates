import type { AdminClientDetailDto } from "@pilates/api-contracts";
import { screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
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
import { renderAdmin } from "../../test/render-admin";
import { signedInHandlers } from "../../test/session-handlers";

let listReads = 0;
const closures: string[] = [];
const handlers = (
  detail: AdminClientDetailDto,
  close: () => Response = () =>
    jsonResponse({
      closedWaitlistEntries: 1,
      cancelledBookings: 3,
      cancelledEvaluations: 1,
      forfeitedClasses: 5,
      forfeitedCreditCentavos: 105_000,
    }),
) => [
  http.get(apiUrl(clientsPath), () => {
    listReads += 1;
    return jsonResponse(clientPage([lucia]));
  }),
  http.get(apiUrl(`${clientsPath}/:clientId`), () => jsonResponse(detail)),
  acquisitionHandler(),
  http.post(apiUrl(`${clientsPath}/:clientId/closure`), ({ params }) => {
    closures.push(String(params.clientId));
    return close();
  }),
];

const openDialog = async () => {
  const rendered = renderAdmin("/clientas");
  await rendered.user.click(
    await screen.findByRole("button", { name: "Lucía Fernández" }),
  );
  const panel = await screen.findByRole("region", { name: "Lucía Fernández" });
  await rendered.user.click(
    await within(panel).findByRole("button", { name: "Cerrar cuenta" }),
  );
  return {
    ...rendered,
    dialog: await screen.findByRole("alertdialog", {
      name: "¿Cerrar la cuenta de Lucía Fernández?",
    }),
  };
};

describe("AW22 Cerrar cuenta", () => {
  useMockServer();
  beforeEach(() => {
    listReads = 0;
    closures.length = 0;
    server.use(...signedInHandlers(), acquisitionHandler());
  });

  it("counts the gifts she loses with her Plan's classes (W22)", async () => {
    const { subscription } = luciaDetail;
    server.use(
      ...handlers({
        ...luciaDetail,
        subscription: {
          ...subscription,
          subscription: { ...subscription.subscription!, extraClasses: 1 },
        },
      }),
    );
    const { dialog } = await openDialog();
    expect(dialog).toHaveTextContent("pierde las 6 clases que le quedan.");
  });

  it("lists what closing does for this Client before asking to confirm", async () => {
    server.use(...handlers(luciaDetail));
    const { dialog } = await openDialog();

    for (const line of [
      "Se cancelan sus 3 reservas futuras y su evaluación nutricional, sin descontar nada.",
      "Sale de 1 lista de espera.",
      "Su plan Paquete de 8 clases termina hoy, sin reembolso; pierde las 5 clases que le quedan.",
      "Se cierra su sesión en todos sus dispositivos y su correo queda libre.",
      "Se borran su nombre, correo, teléfono y foto. Sus pagos y clases se conservan sin sus datos, para la contabilidad del estudio.",
      "Esta acción no se puede deshacer.",
    ]) {
      expect(dialog).toHaveTextContent(line);
    }
    expect(within(dialog).queryByText(/crédito/)).not.toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: "Cerrar" }),
    ).toBeInTheDocument();
    expect(closures).toEqual([]);
  });

  // FIX-090: a Plan already paid that has not started ends too (walkthrough
  // n.º 78), so the confirmation says it.
  it("says her prepaid next Plan ends too, without a refund", async () => {
    const current = luciaDetail.subscription.subscription;
    if (current == null) throw new Error("Lucía has a Plan");
    server.use(
      ...handlers({
        ...luciaDetail,
        subscription: {
          ...luciaDetail.subscription,
          nextSubscription: {
            ...current,
            id: "5b1b2c3d-0000-5000-8000-000000000099",
            planName: "Mensual 16 clases",
            startsOn: "2026-12-03",
            endsOn: "2027-01-01",
          },
        },
      }),
    );
    const { dialog } = await openDialog();

    expect(dialog).toHaveTextContent(
      "Su próximo plan Mensual 16 clases, ya pagado, que empezaba el jue 3 dic, también termina, sin reembolso.",
    );
  });

  it("names only the lines that always apply to a Client with nothing ahead", async () => {
    server.use(
      ...handlers({
        ...luciaDetail,
        subscription: { status: "none", subscription: null },
        creditAvailableCentavos: 0,
        closure: {
          futureBookingCount: 0,
          activeWaitlistEntryCount: 0,
          upcomingEvaluationCount: 0,
          transferPaymentPending: false,
        },
      }),
    );
    const { dialog } = await openDialog();

    expect(dialog).toHaveTextContent(
      "Se cierra su sesión en todos sus dispositivos y su correo queda libre.",
    );
    expect(dialog).not.toHaveTextContent(/Su plan|Se cancelan|Sale de/);
    expect(within(dialog).queryByRole("status")).not.toBeInTheDocument();
  });

  it("closes the Account, reloads Clientes, and says so above the table", async () => {
    server.use(...handlers(luciaDetail));
    const { dialog, user } = await openDialog();
    const readsBefore = listReads;

    await user.click(
      within(dialog).getByRole("button", { name: "Cerrar cuenta" }),
    );

    expect(
      await screen.findByText("Cuenta de Lucía Fernández cerrada."),
    ).toBeInTheDocument();
    expect(closures).toEqual([lucia.id]);
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Lucía Fernández" }),
    ).not.toBeInTheDocument();
    await waitFor(() => expect(listReads).toBeGreaterThan(readsBefore));
  });

  it("keeps the dialog open and points to Pagos while a transfer awaits review", async () => {
    server.use(
      ...handlers(luciaDetail, () =>
        problemResponse(409, "closure_payment_pending"),
      ),
    );
    const { dialog, user } = await openDialog();

    await user.click(
      within(dialog).getByRole("button", { name: "Cerrar cuenta" }),
    );

    // Follow-up 337i (Option A): the reason once in a neutral line, one
    // outlined next step and the ×, no grey «Cerrar cuenta».
    expect(await within(dialog).findByRole("status")).toHaveTextContent(
      /^No se puede cerrar todavía: tiene un pago por QR en revisión\.$/,
    );
    expect(within(dialog).getByRole("status")).toHaveAttribute(
      "data-notice",
      "neutral",
    );
    expect(within(dialog).getByRole("status")).toHaveAttribute(
      "data-icon",
      "info",
    );
    expect(within(dialog).queryByRole("alert")).toBeNull();
    expect(
      within(dialog).getByRole("link", { name: "Ir a Pagos" }),
    ).toHaveAttribute("href", "/dinero/pagos");
    expect(
      within(dialog).queryByRole("button", { name: "Cerrar cuenta" }),
    ).toBeNull();
    expect(
      within(dialog).getByRole("button", { name: "Cerrar" }),
    ).toBeInTheDocument();
  });

  it("refuses up front when the summary already shows a pending transfer", async () => {
    server.use(
      ...handlers({
        ...luciaDetail,
        closure: { ...luciaDetail.closure, transferPaymentPending: true },
      }),
    );
    const { dialog } = await openDialog();

    expect(within(dialog).getByRole("status")).toHaveTextContent(
      "No se puede cerrar todavía: tiene un pago por QR en revisión.",
    );
    expect(
      within(dialog).getByRole("link", { name: "Ir a Pagos" }),
    ).toBeInTheDocument();
    expect(
      within(dialog).queryByRole("button", { name: "Cerrar cuenta" }),
    ).toBeNull();
  });

  it("explains a failure and lets the Administrator try again", async () => {
    server.use(
      ...handlers(luciaDetail, () => problemResponse(500, "unexpected_error")),
    );
    const { dialog, user } = await openDialog();

    await user.click(
      within(dialog).getByRole("button", { name: "Cerrar cuenta" }),
    );

    expect(
      await within(dialog).findByText(
        "No pudimos cerrar la cuenta. Inténtalo de nuevo.",
      ),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: "Cerrar cuenta" }),
    ).toBeEnabled();
  });

  it("reads the summary afresh each time the panel opens, since it decides a closure", async () => {
    let bookings = 0;
    server.use(
      http.get(apiUrl(clientsPath), () => jsonResponse(clientPage([lucia]))),
      http.get(apiUrl(`${clientsPath}/:clientId`), () =>
        jsonResponse({
          ...luciaDetail,
          closure: { ...luciaDetail.closure, futureBookingCount: bookings },
        }),
      ),
      acquisitionHandler(),
    );
    const { dialog, user } = await openDialog();
    expect(
      within(dialog).queryByText(/reservas futuras/),
    ).not.toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: "Cerrar" }));
    await user.click(
      within(screen.getByRole("region", { name: "Lucía Fernández" })).getByRole(
        "button",
        { name: "Cerrar" },
      ),
    );
    bookings = 2;
    await user.click(
      await screen.findByRole("button", { name: "Lucía Fernández" }),
    );
    const panel = await screen.findByRole("region", {
      name: "Lucía Fernández",
    });
    await user.click(
      await within(panel).findByRole("button", { name: "Cerrar cuenta" }),
    );

    expect(
      await screen.findByText(/Se cancelan sus 2 reservas futuras/),
    ).toBeInTheDocument();
  });
});
