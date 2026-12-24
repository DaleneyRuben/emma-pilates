import { screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import { formatListDate } from "@pilates/api-contracts";
import { boliviaInstant, formatCivilDate } from "../lib/bolivia-time";
import { centro, page } from "../test/booking-handlers";
import {
  apiUrl,
  jsonResponse,
  problemResponse,
  server,
  useMockServer,
} from "../test/msw";
import { renderAdmin } from "../test/render-admin";
import {
  daniela,
  dayOfNextWeek,
  mondayReformer,
  mondaySchedule,
  nextMonday,
  reformer,
  saturdayEmpty,
  schedulesPath,
  sessionFormHandlers,
  sessionsPath,
  staffPath,
  valeria,
  wednesdayMat,
  weekSessions,
  weeklyScheduleId,
} from "../test/schedule-fixtures";
import { signedInHandlers } from "../test/session-handlers";
import {
  studioSettings,
  studioSettingsPath,
} from "../test/studio-settings-fixtures";
import { useNarrowViewport } from "../test/viewport";
import { classPanelName, openPanelTab } from "../test/class-panel";

const civil = (date: string) => formatListDate(date);

// FIX-091 (W1): the class panel opens on Reservas; these open a tab.
const openSession = async (name: RegExp, tab?: string) => {
  const view = renderAdmin(`/horario?week=${nextMonday}`);
  await view.user.click(await screen.findByRole("button", { name }));
  const panel = await screen.findByRole("region", { name: classPanelName });
  if (tab !== undefined) await openPanelTab(view.user, panel, tab);
  return { ...view, panel };
};

describe("AW03 Editar clase on a desktop browser", () => {
  useMockServer();
  beforeEach(() => {
    server.use(...signedInHandlers(), ...sessionFormHandlers());
    server.use(
      http.get(apiUrl(sessionsPath), () => jsonResponse(weekSessions)),
    );
  });

  it("changes only this Session, sending just what changed", async () => {
    let body: unknown;
    server.use(
      http.patch(
        apiUrl(`${sessionsPath}/${mondayReformer.id}`),
        async ({ request }) => {
          body = await request.json();
          return jsonResponse({});
        },
      ),
    );
    const { panel, user } = await openSession(
      /Reformer Pilates, 07:00/,
      "Editar",
    );

    expect(
      within(panel).getByText("Valeria Peña · 4 de 10 reservas"),
    ).toBeInTheDocument();
    expect(
      within(panel).getByText("Reformer Pilates", { selector: "dd" }),
    ).toBeInTheDocument();
    expect(
      within(panel).getByLabelText("Capacidad"),
    ).toHaveAccessibleDescription("Ajústala si hay equipo fuera de servicio.");

    await user.selectOptions(
      await within(panel).findByLabelText("Instructora"),
      daniela.id,
    );
    await user.clear(within(panel).getByLabelText("Hora"));
    await user.type(within(panel).getByLabelText("Hora"), "08:00");
    await user.click(within(panel).getByRole("button", { name: "Guardar" }));

    await waitFor(() =>
      expect(body).toEqual({
        trainerStaffMemberId: daniela.id,
        startsAt: boliviaInstant(dayOfNextWeek(0), "08:00"),
      }),
    );
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Clase actualizada.",
    );
  });

  it("keeps capacity at or above the booked seats, on the client and from the backend", async () => {
    server.use(
      http.patch(apiUrl(`${sessionsPath}/${mondayReformer.id}`), () =>
        problemResponse(409, "capacity_below_bookings"),
      ),
    );
    const { panel, user } = await openSession(
      /Reformer Pilates, 07:00/,
      "Editar",
    );
    const capacity = within(panel).getByLabelText("Capacidad");

    await user.clear(capacity);
    await user.type(capacity, "3");
    await user.click(within(panel).getByRole("button", { name: "Guardar" }));
    expect(capacity).toHaveAccessibleDescription(
      "No puedes bajar de 4: ya hay 4 reservas confirmadas.",
    );

    await user.clear(capacity);
    await user.type(capacity, "5");
    await user.click(within(panel).getByRole("button", { name: "Guardar" }));
    await waitFor(() =>
      expect(capacity).toHaveAccessibleDescription(
        expect.stringContaining("No puedes bajar de las reservas confirmadas."),
      ),
    );
  });

  it("replaces the weekly schedule from a Vigente desde date and reports the kept Sessions", async () => {
    let body: unknown;
    server.use(
      // 3-A2-08: she no longer works at the Branch, and her name stays.
      http.get(apiUrl(staffPath), () =>
        jsonResponse(page([daniela], { pageSize: 100 })),
      ),
      http.post(
        apiUrl(`${schedulesPath}/${weeklyScheduleId}/replacement`),
        async ({ request }) => {
          body = await request.json();
          return jsonResponse(
            {
              ended: mondaySchedule,
              replacement: mondaySchedule,
              cancelledSessions: 3,
              keptSessions: 1,
              created: 4,
              skipped: 0,
            },
            201,
          );
        },
      ),
    );
    const { panel, user } = await openSession(
      /Reformer Pilates, 07:00/,
      "Serie semanal",
    );

    expect(await within(panel).findByLabelText("Día de la semana")).toHaveValue(
      "1",
    );
    const trainer = within(panel).getByLabelText("Instructora");
    expect(trainer).toHaveValue(valeria.id);
    expect(trainer).toHaveDisplayValue(new RegExp(valeria.name));
    expect(within(panel).getByLabelText("Vigente desde")).toHaveValue(
      formatCivilDate(dayOfNextWeek(0)),
    );
    expect(
      within(panel).getByText(
        "Las clases que ya tienen reservas o lista de espera se mantienen sin cambios.",
      ),
    ).toBeInTheDocument();

    await user.clear(within(panel).getByLabelText("Hora"));
    await user.type(within(panel).getByLabelText("Hora"), "07:30");
    await user.click(within(panel).getByRole("button", { name: "Guardar" }));

    await waitFor(() =>
      expect(body).toEqual({
        branchId: centro.id,
        classTypeId: reformer.id,
        trainerStaffMemberId: valeria.id,
        weekday: 1,
        startsAtLocal: "07:30",
        durationMinutes: 50,
        capacity: 10,
        effectiveFrom: dayOfNextWeek(0),
        effectiveUntil: null,
      }),
    );
    expect(await screen.findByRole("status")).toHaveTextContent(
      `Serie actualizada desde el ${civil(dayOfNextWeek(0))}: 4 clases nuevas; 3 sin reservas se reemplazaron y 1 con reservas se mantiene sin cambios.`,
    );
  });

  it("ends the weekly schedule from a date after confirming", async () => {
    let body: unknown;
    server.use(
      http.post(
        apiUrl(`${schedulesPath}/${weeklyScheduleId}/end`),
        async ({ request }) => {
          body = await request.json();
          return jsonResponse({
            schedule: mondaySchedule,
            cancelledSessions: 2,
            keptSessions: 1,
          });
        },
      ),
    );
    const { panel, user } = await openSession(
      /Reformer Pilates, 07:00/,
      "Serie semanal",
    );

    await user.click(
      await within(panel).findByRole("button", { name: "Terminar la serie" }),
    );
    const confirm = await screen.findByRole("alertdialog", {
      name: "¿Terminar esta serie semanal?",
    });
    expect(
      within(confirm).getByLabelText("Deja de repetirse desde"),
    ).toHaveValue(formatCivilDate(dayOfNextWeek(0)));
    await user.click(
      within(confirm).getByRole("button", { name: "Terminar serie" }),
    );

    await waitFor(() =>
      expect(body).toEqual({ effectiveFrom: dayOfNextWeek(0) }),
    );
    expect(await screen.findByRole("status")).toHaveTextContent(
      `La serie deja de repetirse desde el ${civil(dayOfNextWeek(0))}: 2 clases sin reservas se cancelaron y 1 con reservas se mantiene.`,
    );
  });

  it("lays each tab out as the owner chose: save then cancel in Editar, the series form then pause and end in Serie semanal (FIX-091)", async () => {
    const { panel, user } = await openSession(
      /Reformer Pilates, 07:00/,
      "Editar",
    );
    const follows = (a: Element, b: Element) =>
      Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

    expect(
      follows(
        within(panel).getByRole("button", { name: "Guardar" }),
        within(panel).getByRole("button", { name: "Cancelar esta clase" }),
      ),
    ).toBe(true);

    await openPanelTab(user, panel, "Serie semanal");
    const save = await within(panel).findByRole("button", { name: "Guardar" });
    const pause = within(panel).getByRole("button", {
      name: "Pausar la serie",
    });
    const end = within(panel).getByRole("button", {
      name: "Terminar la serie",
    });
    expect(follows(save, pause)).toBe(true);
    expect(follows(pause, end)).toBe(true);
    expect(
      within(panel).getByText(/Serie semanal · cada lunes 07:00/),
    ).toBeInTheDocument();
  });

  it("cancels a booked Session as a last resort, naming the refunds and the notified waitlist", async () => {
    let calls = 0;
    server.use(
      http.post(apiUrl(`${sessionsPath}/${wednesdayMat.id}/cancel`), () => {
        calls += 1;
        return calls === 1
          ? problemResponse(409, "session_not_cancellable")
          : jsonResponse({ affectedBookings: 10 });
      }),
    );
    const { panel, user } = await openSession(/Mat Pilates, 16:00/, "Editar");

    expect(
      within(panel).getByText(
        "Daniela Ortiz · 10 de 10 reservas · 3 en lista de espera",
      ),
    ).toBeInTheDocument();
    expect(
      within(panel).queryByRole("tab", { name: "Serie semanal" }),
    ).toBeNull();

    const cancel = async () => {
      await user.click(
        within(panel).getByRole("button", { name: "Cancelar esta clase" }),
      );
      const confirm = await screen.findByRole("alertdialog", {
        name: "¿Cancelar esta clase?",
      });
      expect(
        within(confirm).getByText(
          "Se cancelan las 10 reservas y cada clienta recupera su clase, aunque falten menos de 2 h 30. El aviso queda en la app de cada una y de las 3 personas en lista de espera. No se puede deshacer.",
        ),
      ).toBeInTheDocument();
      await user.click(
        within(confirm).getByRole("button", { name: "Sí, cancelar la clase" }),
      );
    };

    await cancel();
    expect(
      await within(panel).findByText(
        "Esta clase ya no se puede cancelar: empezó o ya fue cancelada.",
      ),
    ).toBeInTheDocument();
    // Over its own button, outside the form that saves the class (3-A2-02).
    expect(
      within(panel)
        .getByText(/^Esta clase ya no se puede cancelar/)
        .closest("form"),
    ).toBeNull();

    await cancel();
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Clase cancelada: 10 reservas vuelven a su plan.",
    );
  });

  it("cancels a future Session with no Bookings and names the minimum check", async () => {
    server.use(
      http.get(apiUrl(studioSettingsPath), () => jsonResponse(studioSettings)),
      http.post(apiUrl(`${sessionsPath}/${saturdayEmpty.id}/cancel`), () =>
        jsonResponse({ affectedBookings: 0 }),
      ),
    );
    const { panel, user } = await openSession(
      /Reformer Pilates, 09:00/,
      "Editar",
    );

    expect(
      await within(panel).findByText(
        "Si no llega a 2 reservas, el sistema la cancela sola 3 h antes de empezar.",
      ),
    ).toBeInTheDocument();
    await user.click(
      within(panel).getByRole("button", { name: "Cancelar esta clase" }),
    );
    const confirm = await screen.findByRole("alertdialog", {
      name: "¿Cancelar esta clase?",
    });
    expect(
      within(confirm).getByText(
        "No tiene reservas. Se cancela y desaparece de la app.",
      ),
    ).toBeInTheDocument();
    await user.click(
      within(confirm).getByRole("button", { name: "Sí, cancelar la clase" }),
    );

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Clase cancelada.",
    );
    expect(saturdayEmpty.bookedCount).toBe(0);
  });

  it("leaves the numbers out of the minimum check while the rules are unknown", async () => {
    server.use(
      http.get(apiUrl(studioSettingsPath), () => jsonResponse({}, 503)),
    );
    const { panel } = await openSession(/Reformer Pilates, 09:00/, "Editar");

    expect(
      await within(panel).findByText(
        "Si no llega al mínimo de reservas, el sistema la cancela sola antes de empezar.",
      ),
    ).toBeInTheDocument();
  });
});

describe("AW03 Editar clase on a narrow browser", () => {
  useMockServer();
  useNarrowViewport();
  beforeEach(() => {
    server.use(...signedInHandlers(), ...sessionFormHandlers());
    server.use(
      http.get(apiUrl(sessionsPath), () => jsonResponse(weekSessions)),
    );
  });

  it("opens as a full-screen sheet", async () => {
    const { user } = renderAdmin(`/horario?week=${nextMonday}`);
    await user.click(await screen.findByRole("tab", { name: /^Lun/ }));
    await user.click(
      await screen.findByRole("button", { name: /Reformer Pilates, 07:00/ }),
    );
    expect(
      await screen.findByRole("dialog", { name: "Reformer Pilates" }),
    ).toHaveAttribute("data-presentation", "full-screen");
  });
});
