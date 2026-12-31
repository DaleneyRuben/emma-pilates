import type {
  AssistantClientBookingDto,
  ClassHistoryEntryDto,
} from "@pilates/api-contracts";
import { screen, within } from "@testing-library/react";
import { http } from "msw";
import {
  apiUrl,
  jsonResponse,
  problemResponse,
  server,
  useMockServer,
} from "../../test/msw";
import { evaluationPage, evaluationRow } from "../../test/oversight-fixtures";
import { paymentPage, paymentRow } from "../../test/payment-fixtures";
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
import { useNarrowViewport } from "../../test/viewport";

const assistantClientPath = `/api/v1/assistant/clients/${lucia.id}`;

const upcoming: AssistantClientBookingDto[] = [
  {
    kind: "booking",
    bookingId: "b0000000-0000-5000-8000-000000000001",
    sessionId: "50000000-0000-5000-8000-000000000001",
    branchId: "b1000000-0000-5000-8000-000000000001",
    classTypeName: "Reformer Pilates",
    trainerName: "Daniela Ortiz",
    trainerPhoto: null,
    branchName: "Centro",
    // Thursday 5 November 2026, 18:30 in Bolivia.
    startsAt: "2026-11-05T22:30:00.000Z",
    endsAt: "2026-11-05T23:20:00.000Z",
    capacity: 12,
    bookedCount: 4,
    attendeeInitials: ["VQ", "SG", "IM"],
    actionable: true,
  },
  {
    kind: "waitlist",
    waitlistEntryId: "w0000000-0000-5000-8000-000000000001",
    sessionId: "50000000-0000-5000-8000-000000000002",
    branchId: "b1000000-0000-5000-8000-000000000001",
    classTypeName: "Mat Pilates",
    trainerName: "Daniela Ortiz",
    trainerPhoto: null,
    branchName: "Centro",
    startsAt: "2026-11-06T13:00:00.000Z",
    endsAt: "2026-11-06T13:50:00.000Z",
    capacity: 10,
    bookedCount: 10,
    attendeeInitials: [],
    actionable: true,
  },
];
const history: ClassHistoryEntryDto[] = [
  {
    bookingId: "b0000000-0000-5000-8000-000000000009",
    sessionId: "50000000-0000-5000-8000-000000000009",
    classTypeName: "Barre",
    trainerName: "Carla Rojas",
    trainerPhoto: null,
    branchName: "Equipetrol",
    startsAt: "2026-10-29T22:30:00.000Z",
    endsAt: "2026-10-29T23:20:00.000Z",
    outcome: "attended",
  },
  {
    bookingId: "b0000000-0000-5000-8000-000000000008",
    sessionId: "50000000-0000-5000-8000-000000000008",
    classTypeName: "Mat Pilates",
    trainerName: "Carla Rojas",
    trainerPhoto: null,
    branchName: "Equipetrol",
    startsAt: "2026-10-27T22:30:00.000Z",
    endsAt: "2026-10-27T23:20:00.000Z",
    outcome: "absent",
  },
];

const fileReads: string[] = [];
const fileHandlers = () => [
  http.get(apiUrl(clientsPath), () => jsonResponse(clientPage([lucia]))),
  http.get(apiUrl(`${clientsPath}/:clientId`), () => jsonResponse(luciaDetail)),
  acquisitionHandler(),
  http.get(apiUrl(`${assistantClientPath}/bookings`), () =>
    jsonResponse(upcoming),
  ),
  http.get(apiUrl(`${clientsPath}/:clientId/class-history`), () =>
    jsonResponse(history),
  ),
  http.get(apiUrl("/api/v1/administrator/payments"), ({ request }) => {
    // The Pagos badge reads the studio's pending count.
    if (!new URL(request.url).searchParams.has("clientId")) return undefined;
    fileReads.push(request.url);
    return jsonResponse(
      paymentPage([
        paymentRow("02", lucia.name, {
          clientId: lucia.id,
          planName: "Paquete de 8 clases",
          amountDueCentavos: 50_200,
          method: "cash",
          state: "confirmed",
        }),
      ]),
    );
  }),
  http.get(apiUrl("/api/v1/administrator/evaluations"), ({ request }) => {
    if (!new URL(request.url).searchParams.has("clientId")) return undefined;
    fileReads.push(request.url);
    return jsonResponse(
      evaluationPage([
        evaluationRow("01", lucia.name, "2099-11-04T14:00:00.000Z", {
          nutritionistName: "Gabriela Flores",
        }),
        evaluationRow("02", lucia.name, "2020-10-02T14:00:00.000Z", {
          kind: "follow_up",
          nutritionistName: "Gabriela Flores",
        }),
      ]),
    );
  }),
];

const openLucia = async (role: "region" | "dialog" = "region") => {
  const rendered = renderAdmin("/clientas");
  await rendered.user.click(
    await screen.findByRole("button", { name: "Lucía Fernández" }),
  );
  const panel = await screen.findByRole(role, { name: "Lucía Fernández" });
  return { ...rendered, panel };
};

const tabNames = (panel: HTMLElement) =>
  within(within(panel).getByRole("tablist", { name: "Ficha de la clienta" }))
    .getAllByRole("tab")
    .map((tab) => tab.textContent);

// WEB-040 (follow-up 232): the Client file has tabs Resumen · Reservas ·
// Pagos · Evaluaciones; Pagos is hidden from the Coordinator (ADR-0102).
describe("The Client file's tabs", () => {
  useMockServer();
  beforeEach(() => {
    fileReads.length = 0;
  });

  it("opens on Resumen with the four tabs for the Administrator", async () => {
    server.use(...fileHandlers(), ...signedInHandlers());
    const { panel } = await openLucia();

    expect(tabNames(panel)).toEqual([
      "Resumen",
      "Reservas",
      "Pagos",
      "Evaluaciones",
    ]);
    expect(within(panel).getByRole("tab", { name: "Resumen" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(
      await within(panel).findByRole("img", { name: "5 de 8" }),
    ).toBeVisible();
    // A tab reads its list only when it is opened.
    expect(fileReads).toEqual([]);
  });

  it("lists the upcoming classes, the waitlist, and the past classes under Reservas", async () => {
    server.use(...fileHandlers(), ...signedInHandlers());
    const { panel, user } = await openLucia();

    await user.click(within(panel).getByRole("tab", { name: "Reservas" }));

    const next = await within(panel).findByRole("region", { name: "Próximas" });
    expect(within(next).getByText("18:30")).toBeInTheDocument();
    expect(
      within(next).getByText("Reformer Pilates · jue 5 nov"),
    ).toBeInTheDocument();
    expect(
      within(next).getAllByText("Daniela Ortiz · Sucursal Centro"),
    ).toHaveLength(2);
    expect(within(next).getByText("En espera")).toBeInTheDocument();
    const past = within(panel).getByRole("region", { name: "Historial" });
    const [came, missed] = within(past).getAllByRole("listitem");
    expect(within(came!).getByText("Barre · jue 29 oct")).toBeInTheDocument();
    expect(
      within(came!).getByText("Carla Rojas · Sucursal Equipetrol"),
    ).toBeInTheDocument();
    expect(within(came!).getByText("Asistió")).toBeInTheDocument();
    // RW-clientas-ficha-reservas: the class she missed too.
    expect(
      within(missed!).getByText("Mat Pilates · mar 27 oct"),
    ).toBeInTheDocument();
    expect(within(missed!).getByText("Faltó")).toBeInTheDocument();
    expect(
      within(panel).queryByRole("img", { name: "5 de 8" }),
    ).not.toBeInTheDocument();
  });

  it("lists her sales under Pagos with a way to Dinero", async () => {
    server.use(...fileHandlers(), ...signedInHandlers());
    const { panel, user } = await openLucia();

    await user.click(within(panel).getByRole("tab", { name: "Pagos" }));

    expect(
      await within(panel).findByText("Paquete de 8 clases"),
    ).toBeInTheDocument();
    expect(within(panel).getByText("Bs 502")).toBeInTheDocument();
    expect(within(panel).getByText(/Efectivo/)).toBeInTheDocument();
    expect(within(panel).getByText("Confirmado")).toBeInTheDocument();
    expect(new URL(fileReads[0] ?? "").searchParams.get("clientId")).toBe(
      lucia.id,
    );
    expect(
      within(panel).getByRole("link", { name: "Ver en Dinero" }),
    ).toHaveAttribute("href", expect.stringContaining("/dinero/pagos"));
  });

  it("says once that her classes could not be read", async () => {
    server.use(...fileHandlers(), ...signedInHandlers());
    server.use(
      ...[
        `${assistantClientPath}/bookings`,
        `${clientsPath}/:clientId/class-history`,
      ].map((path) =>
        http.get(apiUrl(path), () => problemResponse(500, "unexpected_error")),
      ),
    );
    const { panel, user } = await openLucia();

    await user.click(within(panel).getByRole("tab", { name: "Reservas" }));

    expect(
      await within(panel).findByText("No pudimos cargar sus reservas."),
    ).toBeInTheDocument();
    expect(
      within(panel).getAllByRole("button", { name: "Reintentar" }),
    ).toHaveLength(1);
  });

  it("offers no «Ver en Dinero» without payments", async () => {
    server.use(...fileHandlers(), ...signedInHandlers());
    server.use(
      http.get(apiUrl("/api/v1/administrator/payments"), () =>
        jsonResponse(paymentPage([])),
      ),
    );
    const { panel, user } = await openLucia();

    await user.click(within(panel).getByRole("tab", { name: "Pagos" }));

    expect(
      await within(panel).findByText("Todavía no tiene pagos."),
    ).toBeInTheDocument();
    expect(
      within(panel).queryByRole("link", { name: "Ver en Dinero" }),
    ).not.toBeInTheDocument();
  });

  it("lists her Evaluations, the coming one and the done one", async () => {
    server.use(...fileHandlers(), ...signedInHandlers());
    const { panel, user } = await openLucia();

    await user.click(within(panel).getByRole("tab", { name: "Evaluaciones" }));

    const first = (
      await within(panel).findByText("Primera evaluación")
    ).closest("li") as HTMLElement;
    expect(within(first).getByText("Próxima")).toBeInTheDocument();
    expect(within(first).getByText(/Gabriela Flores/)).toBeInTheDocument();
    const followUp = within(panel)
      .getByText("Seguimiento")
      .closest("li") as HTMLElement;
    // RW-clientas-ficha-evaluaciones-con: only the coming one has a tag.
    expect(within(followUp).queryByText("Hecha")).not.toBeInTheDocument();
    const params = new URL(fileReads[0] ?? "").searchParams;
    expect(params.get("clientId")).toBe(lucia.id);
    expect(params.has("from")).toBe(false);
  });

  // V07-12: her file said she had never booked one.
  it("says «No asistió» of an Evaluation she missed", async () => {
    server.use(
      http.get(apiUrl("/api/v1/administrator/evaluations"), ({ request }) =>
        new URL(request.url).searchParams.has("clientId")
          ? jsonResponse(
              evaluationPage([
                evaluationRow("02", lucia.name, "2020-10-02T14:00:00.000Z", {
                  missed: true,
                }),
              ]),
            )
          : undefined,
      ),
      ...fileHandlers(),
      ...signedInHandlers(),
    );
    const { panel, user } = await openLucia();
    await user.click(within(panel).getByRole("tab", { name: "Evaluaciones" }));

    expect(await within(panel).findByText("No asistió")).toHaveAttribute(
      "data-status-pill",
    );
    expect(within(panel).queryByText("Próxima")).not.toBeInTheDocument();
  });

  it("hides Pagos, courtesy classes, and returning a class from the Coordinator", async () => {
    server.use(...fileHandlers(), ...coordinatorHandlers());
    const { panel } = await openLucia();

    expect(tabNames(panel)).toEqual(["Resumen", "Reservas", "Evaluaciones"]);
    expect(
      await within(panel).findByRole("img", { name: "5 de 8" }),
    ).toBeVisible();
    expect(
      within(panel).queryByRole("button", {
        name: "Dar clase de cortesía",
      }),
    ).not.toBeInTheDocument();
    expect(
      within(panel).queryByRole("button", { name: "Devolver una clase" }),
    ).not.toBeInTheDocument();
  });
});

describe("The Client file at 420 px", () => {
  useMockServer();
  useNarrowViewport();

  it("fills the screen with the same tabs", async () => {
    server.use(...fileHandlers(), ...signedInHandlers());
    const { panel } = await openLucia("dialog");

    expect(panel).toHaveAttribute("data-presentation", "full-screen");
    expect(tabNames(panel)).toHaveLength(4);
  });
});
