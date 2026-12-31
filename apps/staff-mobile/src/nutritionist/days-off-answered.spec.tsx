import { act, cleanup, fireEvent } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { Dimensions } from "react-native";

import { jsonResponse, routeFetcher } from "../test-support";
import { congress, daysOffList, pickCalendarDay } from "./days-off-fixtures";
import { block, entry, inDays, openAvailability, page, routes } from "./nutritionist-test-support";

jest.setTimeout(30_000);

const daysOffPath = "/api/v1/nutritionist/days-off";
const settle = () => act(async () => new Promise((done) => setTimeout(done, 200)));

type Device = [name: string, width: number, height: number];
const devices: Device[] = [
  ["phone", 402, 874],
  ["tablet", 1366, 1024],
];

/** She asks for a day with an evaluation, leaves the tab, and comes back to `answer`. */
async function askAndComeBack([, width, height]: Device, answer: Record<string, unknown>) {
  jest.spyOn(Dimensions, "get").mockReturnValue({ width, height, scale: 2, fontScale: 1 });
  const day = inDays(4);
  const asked = congress({ startsOn: day, endsOn: day });
  let items: unknown[] = [];
  const screen = await openAvailability(
    routeFetcher(
      routes({
        "/api/v1/nutritionist/availability-blocks": () => jsonResponse([block()]),
        "/api/v1/nutritionist/evaluations": () =>
          jsonResponse(page([entry("evaluation-sofia", day, "09:00", "Sofía Guzmán", "first")])),
        [daysOffPath]: () => jsonResponse(daysOffList(items)),
        [`POST ${daysOffPath}`]: () => {
          items = [asked];
          return jsonResponse(asked, 201);
        },
      }),
    ),
  );
  await fireEvent.press(await screen.findByRole("button", { name: "Pedir días libres" }));
  await fireEvent.press(await screen.findByRole("button", { name: "Desde: Elegir" }));
  await pickCalendarDay(screen, day);
  await fireEvent.changeText(screen.getByLabelText("Motivo"), "Congreso");
  await fireEvent.press(
    await screen.findByRole("button", { name: "Enviar pedido a administración" }),
  );
  expect(await screen.findByText("Pedido enviado")).toBeOnTheScreen();

  items = [{ ...asked, ...answer }];
  await fireEvent.press(screen.getByTestId("tab-profile"));
  await settle();
  await fireEvent.press(screen.getByTestId("tab-availability"));
  await settle();
  return screen;
}

// E-N11b, N11d: «Pedido enviado» waits for the answer; a refusal's reason takes its place.
describe.each(devices)("a days-off request administration answered (%s)", (...device) => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  it("keeps saying it was sent while nobody answered", async () => {
    const screen = await askAndComeBack(device, {});
    expect(screen.getByText("Pedido enviado")).toBeOnTheScreen();
    expect(screen.getByText("Pendiente")).toBeOnTheScreen();
  });

  it("says the reason once it is refused", async () => {
    const screen = await askAndComeBack(device, {
      state: "rejected",
      rejectionReason: "¿Puedes el martes?",
      decidedAt: new Date().toISOString(),
    });
    expect(screen.getByText("Motivo del rechazo: «¿Puedes el martes?»")).toBeOnTheScreen();
    expect(screen.queryByText("Pedido enviado")).toBeNull();
  });
});
