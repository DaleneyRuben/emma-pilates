import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { Dimensions } from "react-native";

import { jsonResponse, routeFetcher } from "../test-support";
import {
  block,
  inDays,
  openAvailability,
  pickTime,
  routes,
  today,
} from "./nutritionist-test-support";

jest.setTimeout(30_000);

const path = "/api/v1/nutritionist/availability-blocks";
const monday = block({ upcomingBookedCount: 0 });
const friday = block({ id: "block-friday", weekday: 5, upcomingBookedCount: 0 });
/** The server answers the changed block as a new one. */
const changedFriday = (effectiveFrom: string) =>
  block({
    id: "block-friday-2",
    weekday: 5,
    endsAtLocal: "14:30",
    effectiveFrom,
    upcomingBookedCount: 0,
  });

/** On a tablet, makes Friday end at 14:30; then the list holds `after`. Answers the chosen rows. */
async function saveFriday(replacement: ReturnType<typeof block>, after: unknown[]) {
  jest
    .spyOn(Dimensions, "get")
    .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
  let saved = false;
  const fetcher = routeFetcher(
    routes({
      [path]: () => jsonResponse(saved ? after : [monday, friday]),
      [`POST ${path}/block-friday/replacement`]: () => {
        saved = true;
        const ended = { ...friday, effectiveUntil: replacement.effectiveFrom };
        return jsonResponse({ ended, replacement, withdrawnSlots: 3, keptEvaluations: 0 }, 201);
      },
    }),
  );
  const screen = await openAvailability(fetcher);
  await fireEvent.press(
    await screen.findByRole("button", { name: "Editar horario Viernes, 9:00 – 13:00" }),
  );
  const panel = within(screen.getByTestId("availability-form-panel"));
  await fireEvent.press(panel.getByRole("button", { name: "Hora de fin: 13:00" }));
  await pickTime(screen, "14:30");
  await fireEvent.press(panel.getByRole("button", { name: "Guardar" }));
  await screen.findByRole("button", { name: "Editar horario Viernes, 9:00 – 14:30" });
  return () =>
    screen
      .getAllByRole("button", { name: /^Editar horario / })
      .filter((row) => row.props.accessibilityState?.selected === true)
      .map((row) => row.props.accessibilityLabel as string);
}

// N05T: saving keeps the chosen block, though the server gives the changed one another id.
describe("the chosen availability block after saving it on a tablet", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  it("is the changed one when the change applies from today", async () => {
    const changed = changedFriday(today);
    const chosen = await saveFriday(changed, [monday, changed]);
    await waitFor(() => expect(chosen()).toEqual(["Editar horario Viernes, 9:00 – 14:30"]));
  });

  it("is still the one that was open when the change applies later", async () => {
    const changed = changedFriday(inDays(7));
    const after = [monday, { ...friday, effectiveUntil: inDays(7) }, changed];
    const chosen = await saveFriday(changed, after);
    await waitFor(() => expect(chosen()).toEqual(["Editar horario Viernes, 9:00 – 13:00"]));
  });
});
