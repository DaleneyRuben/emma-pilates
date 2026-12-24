import { screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import { formatListDate } from "@pilates/api-contracts";
import { classPanelName, openPanelTab } from "../test/class-panel";
import { apiUrl, jsonResponse, server, useMockServer } from "../test/msw";
import { renderAdmin } from "../test/render-admin";
import {
  daniela,
  dayOfNextWeek,
  mondayReformer,
  nextMonday,
  sessionFormHandlers,
  sessionsPath,
  weekSessions,
} from "../test/schedule-fixtures";
import { signedInHandlers } from "../test/session-handlers";
import { studioRules, studioRulesPath } from "../test/studio-settings-fixtures";

const openDialog = async (block: RegExp, tab: string, action: string) => {
  const { user } = renderAdmin(`/horario?week=${nextMonday}`);
  await user.click(await screen.findByRole("button", { name: block }));
  const panel = await screen.findByRole("region", { name: classPanelName });
  await openPanelTab(user, panel, tab);
  await user.click(await within(panel).findByRole("button", { name: action }));
  return screen.findByRole("alertdialog");
};
const cancelDialog = (block: RegExp) =>
  openDialog(block, "Editar", "Cancelar esta clase");
const rowsOf = (dialog: HTMLElement) =>
  within(dialog)
    .getAllByRole("listitem")
    .map((row) => row.textContent?.replaceAll("\u00a0", " "));

describe("16B: which class is cancelled", () => {
  useMockServer();
  beforeEach(() => {
    server.use(...signedInHandlers(), ...sessionFormHandlers());
    server.use(
      http.get(apiUrl(sessionsPath), () => jsonResponse(weekSessions)),
      http.get(apiUrl(studioRulesPath), () => jsonResponse(studioRules)),
    );
  });

  it("shows the day, the class, its hours and who teaches it", async () => {
    const dialog = await cancelDialog(/Mat Pilates, 16:00/);

    expect(dialog).toHaveAccessibleName("¿Cancelar esta clase?");
    expect(
      within(dialog).getByText(
        (_, element) =>
          element?.tagName === "P" &&
          element.textContent === formatListDate(dayOfNextWeek(2)),
      ),
    ).toBeVisible();
    expect(within(dialog).getByText("Mat Pilates")).toBeVisible();
    expect(within(dialog).getByText(/^16:00 – /)).toBeVisible();
    expect(within(dialog).getByText("Daniela Ortiz")).toBeVisible();
    await waitFor(() =>
      expect(rowsOf(dialog)).toEqual([
        "Se cancelan las 10 reservas y cada clienta recupera su clase, aunque falten menos de 2 h 30.",
        "El aviso queda en la app de cada una y de las 3 personas en lista de espera.",
        "No se puede deshacer.",
      ]),
    );
  });

  it("says one thing of a class with no bookings", async () => {
    const dialog = await cancelDialog(/, 09:00/);
    expect(rowsOf(dialog)).toEqual([
      "No tiene reservas. Se cancela y desaparece de la app.",
    ]);
  });

  it("shows the day of a weekly series and its own teacher", async () => {
    // Daniela stands in for Valeria this week only.
    server.use(
      http.get(apiUrl(sessionsPath), () =>
        jsonResponse([
          {
            ...mondayReformer,
            trainerStaffMemberId: daniela.id,
            trainerName: daniela.name,
          },
        ]),
      ),
    );
    const dialog = await openDialog(
      /Reformer Pilates, 07:00/,
      "Serie semanal",
      "Terminar la serie",
    );

    expect(
      within(dialog).getByText(
        (_, element) =>
          element?.tagName === "P" &&
          element.textContent?.trim() === "Cada lun",
      ),
    ).toBeVisible();
    expect(within(dialog).getByText("07:00 – 07:50")).toBeVisible();
    expect(await within(dialog).findByText("Valeria Peña")).toBeVisible();
    expect(rowsOf(dialog)).toEqual([
      "Las clases sin reservas se cancelan.",
      "Las que tienen reservas o lista de espera se mantienen.",
    ]);
    expect(dialog).not.toHaveTextContent(/deja de repetirse desde la fecha/);
  });
});
