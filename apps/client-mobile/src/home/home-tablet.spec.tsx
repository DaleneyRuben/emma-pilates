import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { addCivilDays, boliviaCivilDate, clearMobileQueryCache } from "@pilates/mobile-core";
import { Dimensions, type StyleProp, StyleSheet, type ViewStyle } from "react-native";

import App from "../../App";
import { payment } from "../payments/purchase-test-support";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(20_000);

const today = boliviaCivilDate(new Date());
const profile = {
  id: "client-1",
  name: "Carla Méndez",
  email: "carla@example.com",
  phone: "+59170000000",
  referralCode: "REF-CARLA",
};
const active = {
  status: "active",
  subscription: {
    id: "subscription-1",
    planName: "Trimestral",
    originalClassAllowance: 36,
    remainingClassAllowance: 25,
    startsOn: addCivilDays(today, -5),
    endsOn: addCivilDays(today, 85),
  },
};
const booking = {
  kind: "booking",
  bookingId: "booking-1",
  sessionId: "session-1",
  branchId: "branch-1",
  classTypeName: "Mat Pilates",
  trainerName: "Daniela Ortiz",
  trainerPhoto: null,
  branchName: "Norte",
  startsAt: "2099-11-03T23:00:00.000Z",
  endsAt: "2099-11-03T23:50:00.000Z",
  capacity: 8,
  bookedCount: 3,
  attendeeInitials: ["LM", "SP"],
};
const laterBooking = {
  ...booking,
  bookingId: "booking-2",
  sessionId: "session-2",
  startsAt: "2099-11-05T23:00:00.000Z",
  endsAt: "2099-11-05T23:50:00.000Z",
};
const rejectedPayment = {
  ...payment,
  state: "rejected",
  rejectionReason: "El monto no coincide.",
};
const promotion = {
  id: "promotion-1",
  headline: "Trae a una amiga en diciembre",
  description: "Su primera clase es gratis.",
  image: {
    sources: [
      {
        url: "/api/v1/promotion-images/asset-1/promotion_1440/version-1",
        mediaType: "image/webp",
        width: 1440,
        height: 810,
      },
    ],
  },
};

function useWidth(width: number) {
  jest.spyOn(Dimensions, "get").mockReturnValue({ fontScale: 1, height: 1194, scale: 2, width });
}

async function openHome(bookings: unknown[], extra: Parameters<typeof routeFetcher>[0] = {}) {
  const screen = await render(
    <App
      runtime={createClientRuntime(
        routeFetcher({
          "/api/v1/bookings": () => jsonResponse(bookings),
          "/api/v1/clients/current": () => jsonResponse(profile),
          "/api/v1/clients/current/subscription": () => jsonResponse(active),
          "/api/v1/promotions": () => jsonResponse([promotion]),
          ...extra,
        }),
      )}
    />,
  );
  await waitFor(() => expect(screen.getByText("Hola, Carla")).toBeOnTheScreen());
  return screen;
}

function hasStyle(node: { props: { style?: unknown } }, expected: Record<string, number>) {
  const flat = StyleSheet.flatten(node.props.style as StyleProp<ViewStyle>) ?? {};
  return Object.entries(expected).every(
    ([key, value]) => (flat as Record<string, unknown>)[key] === value,
  );
}

type Json = { props?: Record<string, unknown>; children?: (Json | string)[] | null };

/** The test IDs among `ids` in screen order, top to bottom. */
function order(screen: Awaited<ReturnType<typeof openHome>>, ids: string[]) {
  const found: string[] = [];
  const walk = (node: Json | Json[] | string | null) => {
    if (node === null || typeof node === "string") return;
    if (Array.isArray(node)) return node.forEach(walk);
    const id = node.props?.testID as string | undefined;
    if (id !== undefined && ids.includes(id) && !found.includes(id)) found.push(id);
    (node.children ?? []).forEach(walk);
  };
  walk(screen.toJSON() as Json | Json[] | null);
  return found;
}

// Follow-up 289 (02T): Inicio in a centred 720 pt column on a tablet, the
// next class beside the Plan, then «Reservar otra clase» and the promotion.
describe("Client Inicio on a tablet (02T)", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  it("keeps the band's content and the page in a centred 720 pt column", async () => {
    useWidth(834);
    const screen = await openHome([]);

    expect(screen.getByTestId("home-header-content")).toHaveStyle({
      alignSelf: "center",
      maxWidth: 720,
    });
    const column = screen.getByTestId("tablet-column");
    expect(column).toHaveStyle({ alignSelf: "center", maxWidth: 720 });
    expect(within(column).getByText("Accesos rápidos")).toBeOnTheScreen();
    expect(within(column).getByTestId("shortcut-tiles")).toHaveStyle({ flexDirection: "row" });
  });

  // Redesign 02T: the next class beside the Plan and the button, then the
  // promotion, then «Después» beside the shortcuts.
  it("puts the next class beside the Plan and the button, and the next classes beside the shortcuts", async () => {
    useWidth(834);
    const screen = await openHome([booking, laterBooking]);

    await waitFor(() => expect(screen.getByTestId("home-next-class")).toBeOnTheScreen());
    const [topLeft, bottomLeft] = screen.getAllByTestId("tablet-columns-left");
    const [topRight, bottomRight] = screen.getAllByTestId("tablet-columns-right");
    // Audit CB-23 (02T): the pairs span the iPad's full content width, 1.15 : 1
    // and 24 pt apart, each column a 12 pt stack, the page 16 pt apart.
    const column = screen.getByTestId("tablet-column");
    expect(StyleSheet.flatten(column.props.style).maxWidth).toBeUndefined();
    // 02T: the date, the greeting and the bell line up with the pairs' edges.
    expect(screen.queryByTestId("home-header-content")).toBeNull();
    expect(column).toHaveStyle({ gap: 16 });
    expect(screen.getAllByTestId("tablet-columns")[0]).toHaveStyle({ gap: 24 });
    expect(topLeft).toHaveStyle({ flex: 1.15, gap: 12 });
    expect(topRight).toHaveStyle({ flex: 1, gap: 12 });
    expect(within(topLeft!).getByTestId("home-next-class")).toBeOnTheScreen();
    expect(within(topRight!).getByTestId("home-plan-card")).toBeOnTheScreen();
    expect(
      within(topRight!).getByRole("button", { name: "Reservar otra clase" }),
    ).toBeOnTheScreen();
    expect(within(bottomLeft!).getByText("Después")).toBeOnTheScreen();
    // Rule R21: the page already leads with the first one.
    expect(within(bottomLeft!).getAllByRole("button")).toHaveLength(1);
    expect(within(bottomRight!).getByText("Accesos rápidos")).toBeOnTheScreen();
    expect(within(bottomRight!).getByTestId("shortcut-tiles")).toHaveStyle({
      flexDirection: "column",
    });
    // Stacked, a tile keeps its own height (40 pt disc and 12 pt padding).
    const tile = within(bottomRight!).getByRole("button", { name: "Evaluación nutricional" });
    expect(tile).toHaveStyle({ minHeight: 64, padding: 12 });
    expect(tile).not.toHaveStyle({ flex: 1 });
    await waitFor(() => expect(screen.getByTestId("promotions-carousel")).toBeOnTheScreen());
    expect(order(screen, ["home-next-class", "promotions-carousel", "home-upcoming"])).toEqual([
      "home-next-class",
      "promotions-carousel",
      "home-upcoming",
    ]);
  });

  // Follow-up 361 (19A): her only class is already «Tu próxima clase».
  it.each([800, 1194])("does not list her only class again at %i pt", async (width) => {
    useWidth(width);
    const screen = await openHome([booking]);

    await waitFor(() => expect(screen.getByTestId("home-next-class")).toBeOnTheScreen());
    expect(screen.queryByText("Después")).toBeNull();
    expect(screen.getByTestId("shortcut-tiles")).toHaveStyle({ flexDirection: "row" });
  });

  // Board 02T Android (800 pt, audit row 31): one column where only the next
  // class and the Plan pair up; the button, the next classes and the shortcuts
  // follow one under another, the tiles side by side.
  it("pairs only the next class and the Plan on an 800 pt Android tablet", async () => {
    useWidth(800);
    const screen = await openHome([booking]);

    await waitFor(() => expect(screen.getByTestId("home-next-class")).toBeOnTheScreen());
    const pair = within(screen.getByTestId("home-pair"));
    expect(pair.getByTestId("home-next-class")).toBeOnTheScreen();
    expect(pair.getByTestId("home-plan-card")).toBeOnTheScreen();
    expect(pair.queryByRole("button", { name: "Reservar otra clase" })).toBeNull();
    expect(screen.getAllByTestId(/^home-pair$/)).toHaveLength(1);
    expect(screen.getByTestId("shortcut-tiles")).toHaveStyle({ flexDirection: "row" });
  });

  // Follow-up 319 and 320: a card spans the 704 pt column (768 less two 32 pt margins).
  it("spans the column with the promotion card at 768 pt", async () => {
    useWidth(768);
    const screen = await openHome([]);

    await waitFor(() => expect(screen.getByTestId("promotions-carousel")).toBeOnTheScreen());
    const card = within(screen.getByTestId("promotions-carousel")).getByText(
      "Trae a una amiga en diciembre",
    );
    let node = card.parent;
    while (node !== null && !hasStyle(node, { width: 704 })) node = node.parent;
    expect(node).not.toBeNull();
  });

  // Follow-up 320: on the iPad's paired layout the card spans the whole content
  // width between the pairs (834 less two 32 pt margins), with no 720 pt cap.
  it("spans the iPad's full content width with the promotion card", async () => {
    useWidth(834);
    const screen = await openHome([booking]);

    await waitFor(() => expect(screen.getByTestId("promotions-carousel")).toBeOnTheScreen());
    const card = within(screen.getByTestId("promotions-carousel")).getByText(
      "Trae a una amiga en diciembre",
    );
    let node = card.parent;
    while (node !== null && !hasStyle(node, { width: 770 })) node = node.parent;
    expect(node).not.toBeNull();
  });

  // On the paired layout every block spans the content width, so the rejected
  // payment's card and its button do too (round 1.7.0, point 5).
  it.each([834, 1194])("spans the %i pt iPad with a rejected payment's card", async (width) => {
    useWidth(width);
    const screen = await openHome([booking], {
      "/api/v1/payments/current": () => jsonResponse(rejectedPayment),
    });

    await waitFor(() => expect(screen.getByTestId("home-notice")).toBeOnTheScreen());
    expect(
      StyleSheet.flatten(screen.getByTestId("home-notice").props.style).maxWidth,
    ).toBeUndefined();
    // The button stands in the same block, so it is as wide.
    expect(
      within(screen.getByTestId("home-notice")).getByRole("button", {
        name: "Subir otro comprobante",
      }),
    ).toBeOnTheScreen();
  });

  it("keeps a notice in the 720 pt column when nothing pairs up", async () => {
    useWidth(1194);
    const screen = await openHome([], {
      "/api/v1/payments/current": () => jsonResponse(rejectedPayment),
    });

    await waitFor(() => expect(screen.getByTestId("home-notice")).toBeOnTheScreen());
    expect(screen.getByTestId("home-notice")).toHaveStyle({ maxWidth: 720 });
  });

  // Follow-up 319 on the iPad Pro 11 (834 pt): the 720 pt column is centred, so
  // the strip bleeds 57 pt to each edge, one page is the column plus 57 and the
  // next card never peeks.
  it("keeps the next promotion card out of the tablet's margins", async () => {
    useWidth(834);
    const screen = await openHome([]);

    await waitFor(() => expect(screen.getByTestId("promotions-carousel")).toBeOnTheScreen());
    const strip = () => screen.getByTestId("promotions-carousel");
    await fireEvent(screen.getByTestId("promotions"), "layout", {
      nativeEvent: { layout: { height: 120, width: 720, x: 0, y: 0 } },
    });
    expect(strip().props.snapToInterval).toBe(777);
    expect(StyleSheet.flatten(strip().props.contentContainerStyle)).toMatchObject({
      gap: 57,
      paddingHorizontal: 57,
    });
  });

  it("leaves a phone's Inicio without the tablet column", async () => {
    useWidth(393);
    const screen = await openHome([booking]);

    await waitFor(() => expect(screen.getByTestId("home-next-class")).toBeOnTheScreen());
    expect(screen.queryByTestId("tablet-column")).toBeNull();
    expect(screen.queryByTestId("tablet-columns")).toBeNull();
    expect(screen.queryByTestId("home-header-content")).toBeNull();
  });
});
