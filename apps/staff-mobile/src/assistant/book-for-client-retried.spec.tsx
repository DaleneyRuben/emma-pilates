import { act, cleanup, fireEvent, render, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { classRosterRoutes, fullDetail } from "../schedule/class-roster-fixtures";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";
import { assistant, assistantRoutes, lucia, openLucia, sessionDetail } from "./assistant-fixtures";

jest.setTimeout(30_000);

const settle = () => act(async () => new Promise((done) => setTimeout(done, 300)));

/** The class, full or not, whose bookings are answered in order; `keys` are those sent. */
function classWith(full: boolean, answers: ("lost" | number)[]) {
  const keys: (string | null)[] = [];
  const answer = (init?: RequestInit) => {
    keys.push(new Headers(init?.headers).get("idempotency-key"));
    const status = answers.shift() ?? 201;
    if (status === "lost") throw new TypeError("Network request failed");
    return status === 201
      ? jsonResponse({ id: "made-1" }, 201)
      : jsonResponse({ code: "refused", status }, status);
  };
  return {
    keys,
    routes: {
      "/api/v1/sessions/session-1": () => jsonResponse(full ? fullDetail : sessionDetail),
      [`POST /api/v1/sessions/session-1/${full ? "waitlist-entries" : "bookings"}`]: answer,
    },
  };
}
type Routes = ReturnType<typeof classWith>["routes"];

/** Each opens the class for Lucía and gives back the tap that books it. */
const fromHerFile = async (routes: Routes, full: boolean) => {
  const screen = await openLucia({ ...assistantRoutes(), ...routes });
  await fireEvent.press(await screen.findByRole("button", { name: "Reservar clase" }));
  await fireEvent.press(await screen.findByRole("button", { name: /^Reformer Pilates \d/ }));
  return async () => {
    await fireEvent.press(
      await screen.findByTestId(full ? "session-join-waitlist" : "session-book"),
    );
    await settle();
  };
};
const fromTheClass = async (routes: Routes, full: boolean) => {
  const fetcher = routeFetcher(
    classRosterRoutes(assistant, {
      "/api/v1/assistant/clients?query=luc": () => jsonResponse([lucia]),
      ...routes,
    }),
  );
  const screen = await render(<App runtime={createStaffRuntime(fetcher, "assistant")} />);
  await fireEvent.press(await screen.findByTestId("tab-schedule", {}, { timeout: 10_000 }));
  await fireEvent.press(await screen.findByTestId("schedule-session-session-1"));
  await fireEvent.press(
    await screen.findByRole("button", {
      name: full ? "Anotar en lista de espera" : "Agregar una clienta",
    }),
  );
  const sheet = within(await screen.findByTestId("add-client-sheet"));
  await fireEvent.changeText(sheet.getByLabelText("Buscar por nombre, teléfono o correo"), "luc");
  await fireEvent.press(await sheet.findByRole("button", { name: /Lucía Fernández, 5/ }));
  return async () => {
    await fireEvent.press(await screen.findByTestId("add-client-confirm-action"));
    await settle();
  };
};

// ADR-0060: the key tells the API that the next tap is the same booking, so none is refused as repeated.
describe.each([
  ["her file", "books", fromHerFile, false],
  ["her file", "joins the waitlist", fromHerFile, true],
  ["the class", "books", fromTheClass, false],
  ["the class", "joins the waitlist", fromTheClass, true],
] as const)("from %s, who %s for a Client and tries again", (_from, _what, open, full) => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it.each(["lost", 503] as const)("sends the same request (%s)", async (first) => {
    const { keys, routes } = classWith(full, [first]);
    const send = await open(routes, full);
    await send();
    await send();
    expect(keys).toEqual([expect.any(String), keys[0]]);
  });

  it("sends a new one after a refusal", async () => {
    const { keys, routes } = classWith(full, [409]);
    const send = await open(routes, full);
    await send();
    await send();
    expect(keys).toHaveLength(2);
    expect(keys[1]).not.toBe(keys[0]);
  });
});
