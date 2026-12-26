import { screen, within } from "@testing-library/react";
import { http } from "msw";
import { openFile, pausePath } from "../../../test/health-pause-file";
import {
  grantPreview,
  noHealthPauses,
  splitPause,
} from "../../../test/health-pause-fixtures";
import { apiUrl, jsonResponse, server, useMockServer } from "../../../test/msw";
import { luciaDetail } from "../../../test/people-fixtures";

// Follow-up 354 (R14): a renewal inside a health pause leaves it on two Plans.
describe("a health pause two Plans share, in the Client's file", () => {
  useMockServer();

  const splitFile = (daysAgo: number) => {
    const [first, rest] = splitPause(daysAgo);
    // The API joins only the halves that are not over.
    const from = first.state === "ended" ? rest : first;
    return openFile({
      health: { ...noHealthPauses, pauses: [rest, first] },
      detail: {
        ...luciaDetail,
        planPause: {
          running: daysAgo >= 0,
          startsOn: from.startsOn,
          endsOn: rest.endsOn,
        },
      },
    });
  };

  it("is one running pause, and only ends", async () => {
    let asked: unknown;
    server.use(
      http.post(apiUrl(`${pausePath}/preview`), ({ params }) => {
        asked = params.pauseId;
        return jsonResponse({ ...grantPreview, action: "end" });
      }),
    );
    const { user, panel } = await splitFile(2);

    expect(
      await within(panel).findAllByRole("heading", { name: "Pausa por salud" }),
    ).toHaveLength(1);
    expect(
      within(panel).getByText("mar 19 ene (antes mar 29 dic)"),
    ).toBeVisible();
    expect(within(panel).getByText("Ana Méndez · vie 27 nov")).toBeVisible();
    expect(within(panel).queryByText("La cambió")).not.toBeInTheDocument();
    // Nor does it read as a 15-day pause as well.
    expect(within(panel).queryByText(/Vence ahora el/)).not.toBeInTheDocument();
    for (const name of ["Quitar pausa", "Cambiar pausa"]) {
      expect(
        within(panel).queryByRole("button", { name }),
      ).not.toBeInTheDocument();
    }
    await user.click(
      within(panel).getByRole("button", { name: "Terminar pausa" }),
    );
    expect(
      await screen.findByRole("alertdialog", {
        name: "¿Terminar la pausa hoy?",
      }),
    ).toBeVisible();
    expect(asked).toBe(splitPause(2)[1].id);
  });

  it("is still one, and no 15-day pause, once its first half is over", async () => {
    const { panel } = await splitFile(10);
    expect(
      await within(panel).findAllByRole("heading", { name: "Pausa por salud" }),
    ).toHaveLength(1);
    expect(
      within(panel).getByRole("button", { name: "Terminar pausa" }),
    ).toBeVisible();
    expect(within(panel).queryByText(/Vence ahora el/)).not.toBeInTheDocument();
  });

  it("is removed on its first day, as any other", async () => {
    const { panel } = await splitFile(0);
    expect(
      await within(panel).findByRole("button", { name: "Quitar pausa" }),
    ).toBeVisible();
  });

  it("is removed while neither half has started", async () => {
    const { panel } = await splitFile(-3);
    expect(
      await within(panel).findByRole("button", { name: "Quitar pausa" }),
    ).toBeVisible();
    expect(
      within(panel).queryByRole("button", { name: "Terminar pausa" }),
    ).not.toBeInTheDocument();
  });
});
