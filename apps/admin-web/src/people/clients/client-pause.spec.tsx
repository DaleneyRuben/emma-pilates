import { screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import { addDays, boliviaToday } from "../../lib/bolivia-time";
import { apiUrl, jsonResponse, server, useMockServer } from "../../test/msw";
import {
  acquisitionHandler,
  clientPage,
  clientsPath,
  lucia,
  luciaDetail,
} from "../../test/people-fixtures";
import { renderAdmin } from "../../test/render-admin";
import { signedInHandlers } from "../../test/session-handlers";

const openWithFreeze = async (
  startsIn: number,
  endsIn: number,
  state: "approved" | "requested" = "approved",
) => {
  const today = boliviaToday();
  const dates = {
    startsOn: addDays(today, startsIn),
    endsOn: addDays(today, endsIn),
  };
  // The API says whether it runs, and forgets the one that ended.
  const planPause =
    state === "approved" && endsIn >= 0
      ? { ...dates, running: startsIn <= 0 }
      : null;
  server.use(
    ...signedInHandlers(),
    http.get(apiUrl(clientsPath), () =>
      jsonResponse(
        clientPage([{ ...lucia, planEndsOn: addDays(today, 40), planPause }]),
      ),
    ),
    http.get(apiUrl(`${clientsPath}/:clientId`), () =>
      jsonResponse({
        ...luciaDetail,
        planPause,
        subscription: {
          ...luciaDetail.subscription,
          freeze: {
            id: "f0000000-0000-5000-8000-000000000001",
            state,
            ...dates,
          },
        },
      }),
    ),
    acquisitionHandler(),
  );
  const { user } = renderAdmin("/clientas");
  await user.click(
    await screen.findByRole("button", { name: "Lucía Fernández" }),
  );
  const panel = await screen.findByRole("region", { name: "Lucía Fernández" });
  await within(panel).findByText("LUCIA25");
  return panel;
};

const datesLine = (panel: HTMLElement) =>
  within(panel)
    .queryAllByRole("status")
    .find((notice) => notice.dataset.icon === "pause");

// Owner, 2026-12-22: a pause is «En pausa» only while it runs.
describe("a paused Plan in the Client's file", () => {
  useMockServer();

  it.each([
    ["on its first day", 0, 3],
    ["on its last day", -3, 0],
  ])("says «En pausa» %s", async (_when, startsIn, endsIn) => {
    const panel = await openWithFreeze(startsIn, endsIn);

    expect(
      within(panel).getByText("En pausa", { selector: ":not(p *)" }),
    ).toBeInTheDocument();
    expect(within(panel).getByText("Plan actual · en pausa")).toBeVisible();
    // The dates wait for her health pauses: they tell the kinds apart.
    await waitFor(() =>
      expect(datesLine(panel)).toHaveTextContent(
        /^En pausa del .+\. Vence ahora el .+\.$/,
      ),
    );
  });

  it("stays «Activa» with the dates below until the pause starts", async () => {
    const panel = await openWithFreeze(1, 4);

    expect(within(panel).getByText("Activa")).toBeVisible();
    expect(within(panel).getByText("Plan actual")).toBeVisible();
    await waitFor(() =>
      expect(datesLine(panel)).toHaveTextContent(/^En pausa del /),
    );
  });

  it("is «Activa» again the day after the pause ends", async () => {
    const panel = await openWithFreeze(-4, -1);

    expect(within(panel).getByText("Activa")).toBeVisible();
    expect(within(panel).getByText("Plan actual")).toBeVisible();
  });

  it("does not show a pause nobody approved", async () => {
    const panel = await openWithFreeze(0, 3, "requested");

    expect(within(panel).getByText("Activa")).toBeVisible();
    expect(datesLine(panel)).toBeUndefined();
  });

  it("believes the file over an older list row", async () => {
    const day = boliviaToday();
    server.use(
      http.get(apiUrl(clientsPath), () =>
        jsonResponse(
          clientPage([
            {
              ...lucia,
              planEndsOn: addDays(day, 40),
              planPause: { running: true, startsOn: day, endsOn: day },
            },
          ]),
        ),
      ),
      http.get(apiUrl(`${clientsPath}/:clientId`), () =>
        jsonResponse({ ...luciaDetail, planPause: null }),
      ),
      acquisitionHandler(),
      ...signedInHandlers(),
    );
    const { user } = renderAdmin("/clientas");
    await user.click(
      await screen.findByRole("button", { name: "Lucía Fernández" }),
    );
    const panel = await screen.findByRole("region", {
      name: "Lucía Fernández",
    });
    expect(await within(panel).findByText("Activa")).toBeVisible();
    expect(within(panel).queryByText("En pausa")).not.toBeInTheDocument();
  });
});
