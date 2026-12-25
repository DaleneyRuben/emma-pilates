import { act, screen, within } from "@testing-library/react";
import { http } from "msw";
import { boliviaInstant } from "../lib/bolivia-time";
import { apiUrl, jsonResponse, server, useMockServer } from "../test/msw";
import { classPanelName } from "../test/class-panel";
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
import { useWindowWidth } from "../test/viewport";

const cancelledBy = (id: string, cause: string, day: number) => ({
  ...wednesdayMat,
  id,
  startsAt: boliviaInstant(dayOfNextWeek(day), "07:00"),
  endsAt: boliviaInstant(dayOfNextWeek(day), "08:00"),
  bookedCount: 0,
  availableSeats: 10,
  waitlistCount: 0,
  cancellation: {
    cause,
    cancelledAt: boliviaInstant(dayOfNextWeek(0), "06:00"),
    bookedCount: 0,
  },
});
const cancelled = [
  cancelledBy("6f1c2d3e-0000-4000-8000-000000000001", "minimum_not_met", 3),
  cancelledBy("6f1c2d3e-0000-4000-8000-000000000002", "studio", 4),
  cancelledBy("6f1c2d3e-0000-4000-8000-000000000003", "schedule_paused", 5),
];

const linesOf = (block: HTMLElement) =>
  [...block.querySelectorAll("[data-line]")].map((line) => line.textContent);

const answerWeek = (sessions: unknown[]) =>
  server.use(http.get(apiUrl(sessionsPath), () => jsonResponse(sessions)));

const reformerBlock = () =>
  screen.findByRole("button", { name: /^Reformer Pilates, 07:00/ });
const blockOf = (cause: RegExp) => screen.getByRole("button", { name: cause });

describe("4A: who teaches each class of the week", () => {
  useMockServer();
  const resize = useWindowWidth(1440);
  beforeEach(() => {
    server.use(...signedInHandlers(), ...sessionFormHandlers());
  });

  it("names her whole on a laptop, on the colour of the type", async () => {
    answerWeek([mondayReformer, ...cancelled]);
    renderAdmin(`/horario?week=${nextMonday}`);

    const block = await reformerBlock();
    expect(linesOf(block)).toEqual(["07:00 Reformer", "Valeria Peña"]);
    expect(block).toHaveClass("bg-clase-reformer");
    expect(blockOf(/mínimo no alcanzado/)).toHaveTextContent(
      "cancelada · mínimo",
    );
    expect(blockOf(/Cancelada por el estudio/)).toHaveTextContent(
      "cancelada · estudio",
    );
    expect(blockOf(/Serie en pausa/)).toHaveTextContent("serie en pausa");
  });

  it("keeps her first name beside an open class", async () => {
    answerWeek([mondayReformer, wednesdayMat, ...cancelled]);
    const { user } = renderAdmin(`/horario?week=${nextMonday}`);
    await user.click(await reformerBlock());
    await screen.findByRole("region", { name: classPanelName });

    expect(linesOf(await reformerBlock())).toEqual([
      "07:00",
      "Reformer",
      "Valeria",
    ]);
    expect(linesOf(blockOf(/mínimo no alcanzado/))).toEqual([
      "07:00",
      "Mat",
      "Daniela",
    ]);
    expect(blockOf(/mínimo no alcanzado/)).toHaveTextContent(/Danielamínimo$/);
    expect(blockOf(/Cancelada por el estudio/)).toHaveTextContent(/aestudio$/);
    expect(blockOf(/Serie en pausa/)).toHaveTextContent(/aen pausa$/);
  });

  it("adds the initial on a tablet on its side", async () => {
    answerWeek([mondayReformer]);
    renderAdmin(`/horario?week=${nextMonday}`);
    await reformerBlock();
    act(() => resize(1194));

    expect(await screen.findByText("Valeria P.")).toBeVisible();
  });

  it("explains the colours in a week with classes", async () => {
    answerWeek([mondayReformer]);
    renderAdmin(`/horario?week=${nextMonday}`);
    const key = await screen.findByRole("list", { name: "Tipos de clase" });
    expect(
      within(key)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["Reformer", "Mat", "Barre"]);
  });

  it("explains no colour in a week without classes", async () => {
    answerWeek([]);
    renderAdmin(`/horario?week=${nextMonday}`);
    await screen.findByText("No hay clases programadas esta semana.");
    expect(screen.queryByRole("list", { name: "Tipos de clase" })).toBeNull();
  });

  it("leaves the places out of a class of 30 minutes", async () => {
    answerWeek([
      {
        ...mondayReformer,
        endsAt: boliviaInstant(dayOfNextWeek(0), "07:30"),
      },
    ]);
    renderAdmin(`/horario?week=${nextMonday}`);

    const block = await reformerBlock();
    expect(linesOf(block)).toEqual(["07:00 Reformer", "Valeria Peña"]);
    expect(block).not.toHaveTextContent(/lugares/);
  });
});
