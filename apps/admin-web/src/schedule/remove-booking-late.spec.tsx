import { screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import { classPanelName } from "../test/class-panel";
import { stopClockAt } from "../test/fixed-now";
import {
  apiUrl,
  jsonResponse,
  problemResponse,
  server,
  useMockServer,
} from "../test/msw";
import { renderAdmin } from "../test/render-admin";
import { roster, rosterPath } from "../test/roster-fixtures";
import {
  mondayReformer,
  nextMonday,
  sessionFormHandlers,
  sessionsPath,
} from "../test/schedule-fixtures";
import {
  coordinatorHandlers,
  signedInHandlers,
} from "../test/session-handlers";
import {
  studioRules,
  studioRulesHandler,
  studioRulesPath,
} from "../test/studio-settings-fixtures";

const returns =
  "La clase vuelve a su plan y, si hay lista de espera, entra la primera.";
const spend = { name: "Sí, quitar y descontar la clase" };
const booked = roster(mondayReformer.id, ["Lucía Fernández"]);
const bookingId = booked.bookings[0]!.bookingId;

/** That long before the class starts. */
const before = (minutes: number) =>
  new Date(Date.parse(mondayReformer.startsAt) - minutes * 60_000);

// List item 15, booking ADR-0016: inside the Cancellation Window the class is
// spent. The web says so before removing her, and never promises it back.
describe("removing a Client close to the class", () => {
  useMockServer();
  let sent: string[];

  const classHandlers = () => [
    http.get(apiUrl(sessionsPath), () => jsonResponse([mondayReformer])),
    http.get(apiUrl(rosterPath(mondayReformer.id)), () =>
      jsonResponse(sent.length === 0 ? booked : roster(mondayReformer.id)),
    ),
  ];

  beforeEach(() => {
    sent = [];
    server.use(...sessionFormHandlers(), ...signedInHandlers());
    server.use(
      ...classHandlers(),
      http.delete(apiUrl("/api/v1/bookings/:bookingId"), ({ params }) => {
        sent.push(`cancel ${String(params.bookingId)}`);
        return new Response(null, { status: 204 });
      }),
      http.post(
        apiUrl("/api/v1/bookings/:bookingId/late-cancellation"),
        ({ params }) => {
          sent.push(`late ${String(params.bookingId)}`);
          return new Response(null, { status: 204 });
        },
      ),
    );
  });
  afterEach(() => jest.useRealTimers());

  const openPanel = async (minutes: number) => {
    stopClockAt(before(minutes).toISOString());
    const { user } = renderAdmin(`/horario?week=${nextMonday}`);
    await user.click(
      await screen.findByRole("button", { name: /Reformer Pilates, 07:00/ }),
    );
    const panel = within(
      await screen.findByRole("region", { name: classPanelName }),
    );
    const remove = await panel.findByRole("button", {
      name: "Quitar a Lucía Fernández",
    });
    return { user, panel, remove };
  };
  const openSheet = async (minutes: number) => {
    const view = await openPanel(minutes);
    await waitFor(() => expect(view.remove).toBeEnabled());
    await view.user.click(view.remove);
    const sheet = within(
      await screen.findByRole("alertdialog", {
        name: "¿Quitar a Lucía Fernández de esta clase?",
      }),
    );
    return { ...view, sheet };
  };

  it("says the class is spent and removes her", async () => {
    const { user, panel, sheet } = await openSheet(150);
    expect(
      sheet.getByText("Faltan menos de 2 h 30 para la clase."),
    ).toBeVisible();
    expect(sheet.queryByText(returns)).not.toBeInTheDocument();
    await user.click(sheet.getByRole("button", spend));

    // The notice does not say the class went back.
    expect(
      await panel.findByText("Quitamos a Lucía Fernández de la clase."),
    ).toBeVisible();
    expect(sent).toEqual([`late ${bookingId}`]);
  });

  it("removes her with the class back just before the window", async () => {
    const { user, sheet } = await openSheet(151);
    expect(sheet.getByText(returns)).toBeVisible();
    await user.click(sheet.getByRole("button", { name: "Quitar" }));
    await waitFor(() => expect(sent).toEqual([`cancel ${bookingId}`]));
  });

  it("takes the window from the studio rules", async () => {
    server.use(
      studioRulesHandler({ ...studioRules, cancellationWindowMinutes: 240 }),
    );
    const { sheet } = await openSheet(200);
    expect(sheet.getByText("Faltan menos de 4 h para la clase.")).toBeVisible();
    expect(sheet.getByRole("button", spend)).toBeVisible();
  });

  it("asks again, without sending, when the window starts under the sheet", async () => {
    const { user, sheet } = await openSheet(151);
    jest.setSystemTime(before(149));
    await user.click(sheet.getByRole("button", { name: "Quitar" }));

    expect(
      await sheet.findByText("Faltan menos de 2 h 30 para la clase."),
    ).toBeVisible();
    expect(sheet.queryByText(returns)).not.toBeInTheDocument();
    expect(sent).toEqual([]);

    await user.click(sheet.getByRole("button", spend));
    await waitFor(() => expect(sent).toEqual([`late ${bookingId}`]));
  });

  // Her computer's clock may be behind, or the rules may have just changed.
  it("asks again when the server says the window started", async () => {
    const { user, sheet } = await openSheet(200);
    server.use(
      studioRulesHandler({ ...studioRules, cancellationWindowMinutes: 240 }),
      http.delete(apiUrl("/api/v1/bookings/:bookingId"), () =>
        problemResponse(409, "booking_cancellation_window"),
      ),
    );
    await user.click(sheet.getByRole("button", { name: "Quitar" }));

    expect(
      await sheet.findByText("Faltan menos de 4 h para la clase."),
    ).toBeVisible();
    await user.click(sheet.getByRole("button", spend));
    await waitFor(() => expect(sent).toEqual([`late ${bookingId}`]));
  });

  // As in the Staff app: it cannot say what happens to the class.
  it("waits for the rules instead of guessing the window", async () => {
    server.use(
      http.get(apiUrl(studioRulesPath), () => new Promise(() => undefined)),
    );
    const { remove } = await openPanel(100);
    expect(remove).toBeDisabled();
  });

  it("lets the Coordinator do it too", async () => {
    server.use(...coordinatorHandlers());
    server.use(...classHandlers());
    const { user, sheet } = await openSheet(60);
    await user.click(sheet.getByRole("button", spend));
    await waitFor(() => expect(sent).toEqual([`late ${bookingId}`]));
  });

  it("says why when it could not be removed", async () => {
    server.use(
      http.post(apiUrl("/api/v1/bookings/:bookingId/late-cancellation"), () =>
        problemResponse(500, "unexpected_error"),
      ),
    );
    const { user, panel, sheet } = await openSheet(60);
    await user.click(sheet.getByRole("button", spend));
    expect(
      await panel.findByText(
        "No pudimos quitar la reserva. Inténtalo de nuevo.",
      ),
    ).toBeVisible();
  });
});
