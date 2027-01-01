import { screen, within } from "@testing-library/react";
import { http } from "msw";
import { boliviaInstant, boliviaToday, weekStartOf } from "../lib/bolivia-time";
import { apiUrl, jsonResponse, server, useMockServer } from "../test/msw";
import { renderAdmin } from "../test/render-admin";
import {
  dayOfNextWeek,
  mondayReformer,
  nextMonday,
  sessionFormHandlers,
  sessionsPath,
  wednesdayMat,
} from "../test/schedule-fixtures";
import { signedInHandlers } from "../test/session-handlers";
import { useNarrowViewport } from "../test/viewport";

const cancelled = {
  ...wednesdayMat,
  bookedCount: 0,
  availableSeats: 10,
  waitlistCount: 0,
  cancellation: {
    cause: "minimum_not_met",
    cancelledAt: boliviaInstant(dayOfNextWeek(2), "13:00"),
    bookedCount: 1,
  },
};

// RW-horario (345): the week in one card, today's number in a solid circle,
// each class with its hour, short type and places, and a cancelled one in its
// place in a dashed box.
describe("RW-horario: today, the classes and the cancelled ones", () => {
  useMockServer();
  beforeEach(() => {
    server.use(...sessionFormHandlers(), ...signedInHandlers());
  });

  it("marks today with a solid header over a soft column", async () => {
    server.use(http.get(apiUrl(sessionsPath), () => jsonResponse([])));
    renderAdmin(`/horario?week=${weekStartOf(boliviaToday())}`);

    const week = await screen.findByRole("table", { name: "Semana" });
    const headers = within(week).getAllByRole("columnheader");
    const today = headers.findIndex((header) =>
      header.textContent?.endsWith("Hoy"),
    );
    expect(today).toBeGreaterThanOrEqual(0);
    const number = String(Number(boliviaToday().slice(8)));
    expect(within(headers[today]!).getByText(number)).toHaveClass(
      "bg-primario",
      "text-sobre-primario",
    );
    // The other days count their classes instead.
    expect(headers[(today + 1) % 7]).toHaveTextContent(/Sin clases$/);
  });

  it("draws a class with its hour, its short type and the places left", async () => {
    server.use(
      http.get(apiUrl(sessionsPath), () =>
        jsonResponse([mondayReformer, wednesdayMat]),
      ),
    );
    renderAdmin(`/horario?week=${nextMonday}`);

    const reformer = await screen.findByRole("button", {
      name: /^Reformer Pilates, 07:00/,
    });
    expect([...reformer.children].map((line) => line.textContent)).toEqual([
      "07:00 Reformer",
      "Valeria Peña",
      `${mondayReformer.capacity - 4} lugares`,
    ]);
    const full = screen.getByRole("button", { name: /^Mat Pilates, 16:00/ });
    expect([...full.children].map((line) => line.textContent)).toEqual([
      "16:00 Mat",
      "Daniela Ortiz",
      "Llena · 3",
    ]);
  });

  it("draws a cancelled class in its place, and opens it", async () => {
    server.use(
      http.get(apiUrl(sessionsPath), () =>
        jsonResponse([mondayReformer, cancelled]),
      ),
    );
    const { user } = renderAdmin(`/horario?week=${nextMonday}`);

    const block = await screen.findByRole("button", {
      name: "Mat Pilates, 16:00, Daniela Ortiz, Cancelada · mínimo no alcanzado",
    });
    expect(within(block).getByText("16:00").parentElement).toHaveClass(
      "line-through",
    );
    expect(block).toHaveClass("border-dashed");

    await user.click(block);
    expect(
      await screen.findByRole("region", { name: /^Mat Pilates · / }),
    ).toBeInTheDocument();
  });

  describe("on a phone", () => {
    useNarrowViewport();

    it("lists a cancelled class as one line with its time and type", async () => {
      server.use(
        http.get(apiUrl(sessionsPath), () => jsonResponse([cancelled])),
      );
      const { user } = renderAdmin(`/horario?week=${nextMonday}`);
      await user.click(await screen.findByRole("tab", { name: /mié/i }));

      const line = await screen.findByRole("button", {
        name: /Mat Pilates, 16:00, .*Cancelada · mínimo no alcanzado/,
      });
      expect(line).toHaveTextContent(
        /^16:00 · Mat Pilates · cancelada · mínimo$/,
      );
    });

    it("counts each day's classes and names the day that is open", async () => {
      server.use(
        http.get(apiUrl(sessionsPath), () =>
          jsonResponse([mondayReformer, cancelled]),
        ),
      );
      renderAdmin(`/horario?week=${nextMonday}`);
      const monday = await screen.findByRole("tab", { name: /^Lun/ });
      expect(monday).toHaveAccessibleName(/, 1 clase$/);
      expect(screen.getByRole("tab", { name: /^Mié/ })).toHaveAccessibleName(
        /, sin clases$/,
      );
      expect(
        screen.getByRole("heading", { name: /^Lunes \d+$/ }),
      ).toBeVisible();
    });

    it("offers «Nueva clase» once in a week with no class", async () => {
      server.use(http.get(apiUrl(sessionsPath), () => jsonResponse([])));
      renderAdmin(`/horario?week=${nextMonday}`);
      expect(
        await screen.findByText("No hay clases programadas esta semana."),
      ).toBeVisible();
      expect(
        screen.getAllByRole("button", { name: "Nueva clase" }),
      ).toHaveLength(1);
    });
  });
});
