import { act, cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache, createMemoryPushPlatform } from "@pilates/mobile-core";

import { jsonResponse } from "../test-support";
import { detail, endsAt, openDetail, startsAt, subscription } from "./session-detail-test-support";

jest.setTimeout(20_000);

const when = { startsAt: startsAt.toISOString(), endsAt: endsAt.toISOString() };
const booked = {
  kind: "booking",
  bookingId: "booking-1",
  subscriptionId: "subscription-1",
  sessionId: "session-1",
  classTypeName: "Reformer Pilates",
  trainerName: "Emma Vargas",
  branchName: "Centro",
  ...when,
};
const thisClass = {
  relation: "this_class",
  bookingId: "booking-1",
  classTypeName: "Reformer Pilates",
  ...when,
};
const summary = (firstClass: string | null) =>
  jsonResponse({
    welcomeSeen: true,
    attendedThisWeek: 0,
    hasBooked: true,
    firstClass: firstClass === null ? null : { bookingId: firstClass, startsAt: when.startsAt },
    presaleInterestRequested: false,
  });

/** An answer the spec gives when it wants to. */
function held() {
  let give: (response: Response) => void = () => undefined;
  const answer = new Promise<Response>((resolve) => (give = resolve));
  return { answer, give: (response: Response) => act(async () => give(response)) };
}

/** Her class booked on the server; every later answer already knows it. */
async function openAndBook(
  answers: {
    home?: () => Response | Promise<Response>;
    plan?: () => Response | Promise<Response>;
    upcoming?: () => Response | Promise<Response>;
  } = {},
) {
  let hasBooked = false;
  const { screen } = await openDetail(
    {
      "/api/v1/sessions/session-1": () =>
        jsonResponse(hasBooked ? { ...detail(2), yourBooking: thisClass } : detail(3)),
      "/api/v1/clients/current/subscription": () =>
        hasBooked && answers.plan !== undefined
          ? answers.plan()
          : jsonResponse(subscription(hasBooked ? 4 : 5)),
      "/api/v1/bookings": () =>
        hasBooked ? (answers.upcoming?.() ?? jsonResponse([booked])) : jsonResponse([]),
      "GET /api/v1/clients/current/home": () =>
        !hasBooked ? summary(null) : (answers.home?.() ?? summary("booking-1")),
      "POST /api/v1/sessions/session-1/bookings": () => {
        hasBooked = true;
        return jsonResponse({ id: "booking-1", subscriptionId: "subscription-1" }, 201);
      },
    },
    5,
    3,
    { pushPlatform: createMemoryPushPlatform("undetermined").platform },
  );
  await fireEvent.press(screen.getByTestId("session-book"));
  return screen;
}

const settle = () => act(async () => new Promise((resolve) => setTimeout(resolve, 60)));

/** iOS says that a sheet has left the screen once its slide ends. */
async function sheetLeaves(screen: Awaited<ReturnType<typeof openAndBook>>) {
  await waitFor(() => expect(screen.queryByTestId("first-class-sheet")).toBeNull());
}

describe("Booking her first class", () => {
  afterEach(async () => {
    jest.restoreAllMocks();
    await cleanup();
    clearMobileQueryCache();
  });

  // Owner's iPhone, 2026-12-26: the detail offered to cancel the class for a
  // moment before Mis reservas opened.
  it("keeps the class detail as it was, only busy, until Mis reservas opens", async () => {
    const plan = held();
    const screen = await openAndBook({ home: () => summary(null), plan: () => plan.answer });
    await settle();

    expect(screen.getByTestId("session-book")).toHaveProp(
      "accessibilityState",
      expect.objectContaining({ busy: true }),
    );
    expect(screen.queryByText("Cancelar reserva")).toBeNull();
    expect(screen.queryByTestId("session-first-class")).toBeNull();

    await plan.give(jsonResponse(subscription(4)));
    expect(await screen.findByText("Reserva confirmada")).toBeOnTheScreen();
    expect(screen.getByText("Te quedan 4 clases")).toBeOnTheScreen();
    expect(screen.getByTestId("bookings-next-class")).toBeOnTheScreen();

    // Back in Reservar the class is hers, never offered a second time.
    await fireEvent.press(screen.getByRole("tab", { name: /^Reservar$/ }));
    await fireEvent.press(await screen.findByRole("button", { name: /^Reformer Pilates \d/ }));
    expect(await screen.findByText("Sobre la clase")).toBeOnTheScreen();
    expect(screen.queryByTestId("session-book")).toBeNull();
  });

  it("welcomes her in a sheet instead of the notice, and leaves the card with her class", async () => {
    const screen = await openAndBook();

    const sheet = within(await screen.findByTestId("first-class-sheet"));
    expect(sheet.getByText("¡Tu primera clase está reservada!")).toBeOnTheScreen();
    expect(sheet.getByText(/ · Reformer Pilates$/)).toBeOnTheScreen();
    expect(sheet.getByText("Trae medias antideslizantes: son obligatorias.")).toBeOnTheScreen();
    expect(sheet.getByText("Llega 5 a 10 min antes. Hay 10 min de tolerancia.")).toBeOnTheScreen();
    expect(screen.queryByText("Reserva confirmada")).toBeNull();

    await fireEvent.press(sheet.getByRole("button", { name: "Entendido" }));
    await sheetLeaves(screen);
    expect(screen.queryByText("Reserva confirmada")).toBeNull();
    // Under her class and over the button.
    expect(
      screen
        .getAllByTestId(/^(bookings-next-class|session-first-class|bookings-book-another)$/)
        .map((node) => node.props.testID),
    ).toEqual(["bookings-next-class", "session-first-class", "bookings-book-another"]);
  });

  it("offers the notifications only once the sheet has left the screen", async () => {
    const screen = await openAndBook();
    await screen.findByTestId("first-class-sheet");
    await settle();
    expect(screen.queryByTestId("push-permission-sheet")).toBeNull();

    const modal = screen.getByTestId("first-class-sheet-modal");
    const left = modal.props.onDismiss as (() => void) | undefined;
    await fireEvent.press(screen.getByTestId("first-class-sheet-close"));
    await settle();
    expect(screen.queryByTestId("push-permission-sheet")).toBeNull();
    await act(async () => left?.());

    expect(await screen.findByTestId("push-permission-sheet")).toBeOnTheScreen();
  });

  it("opens «Cómo funciona el estudio» and offers the notifications on her return", async () => {
    const screen = await openAndBook();
    await screen.findByTestId("first-class-sheet");
    const left = screen.getByTestId("first-class-sheet-modal").props.onDismiss as () => void;
    await fireEvent.press(screen.getByTestId("first-class-sheet-guide"));
    await act(async () => left());

    expect(
      await screen.findByRole("header", { name: "Cómo funciona el estudio" }),
    ).toBeOnTheScreen();
    await settle();
    expect(screen.queryByTestId("push-permission-sheet")).toBeNull();

    await fireEvent.press(screen.getByRole("tab", { name: /^Mis reservas/ }));
    expect(await screen.findByTestId("push-permission-sheet")).toBeOnTheScreen();
  });

  it.each([
    ["fails", () => jsonResponse({}, 500)],
    ["never comes", () => new Promise<Response>(() => undefined)],
  ])("shows the usual notice when the home summary %s", async (_case, home) => {
    const screen = await openAndBook({ home });

    expect(
      await screen.findByText("Reserva confirmada", undefined, { timeout: 5_000 }),
    ).toBeOnTheScreen();
    await settle();
    expect(screen.queryByTestId("first-class-sheet")).toBeNull();
  });

  // Review: the class is booked already, so nothing late may hold her there.
  it("opens Mis reservas although her Plan and her classes never come", async () => {
    const never = () => new Promise<Response>(() => undefined);
    const screen = await openAndBook({ home: () => summary(null), plan: never, upcoming: never });

    expect(
      await screen.findByText("Reserva confirmada", undefined, { timeout: 5_000 }),
    ).toBeOnTheScreen();
  });

  it("does not welcome her again for an earlier class than the one she had", async () => {
    const screen = await openAndBook({
      upcoming: () =>
        jsonResponse([
          booked,
          {
            ...booked,
            bookingId: "booking-0",
            sessionId: "session-0",
            startsAt: "2099-01-02T12:00:00.000Z",
            endsAt: "2099-01-02T13:00:00.000Z",
          },
        ]),
    });

    expect(await screen.findByText("Reserva confirmada")).toBeOnTheScreen();
    expect(screen.queryByTestId("first-class-sheet")).toBeNull();
  });

  it("leaves a later booking with the notice, without sheet nor card", async () => {
    const screen = await openAndBook({ home: () => summary("booking-0") });

    expect(await screen.findByText("Reserva confirmada")).toBeOnTheScreen();
    expect(screen.queryByTestId("first-class-sheet")).toBeNull();
    expect(screen.queryByTestId("session-first-class")).toBeNull();
  });
});
