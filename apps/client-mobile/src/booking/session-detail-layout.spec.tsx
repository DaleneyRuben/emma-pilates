import { cleanup, within } from "@testing-library/react-native";
import { formatDateTime, formatTitleDate } from "@pilates/api-contracts";
import { clearMobileQueryCache, formatStartTime } from "@pilates/mobile-core";
import { StyleSheet } from "react-native";

import { jsonResponse, studioRules } from "../test-support";
import { endsAt, openDetail, startsAt, subscription } from "./session-detail-test-support";

jest.setTimeout(20_000);

const factValue = (screen: Awaited<ReturnType<typeof openDetail>>["screen"], label: string) =>
  within(screen.getByTestId(`session-fact-${label}`));

// C4 A (decisions of 2026-11-19, Rosa Emma C04): the day, the time and the
// class on the 600 hero; the Trainer, the Branch, the places and the
// free-cancellation limit on a white card; «Reservar esta clase» with what it
// uses on the white footer.
describe("Client Session detail layout", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("names the day, the time, the class and its minutes on the 600 hero", async () => {
    const { screen } = await openDetail({});

    const hero = within(screen.getByTestId("session-hero"));
    expect(screen.getByTestId("session-hero")).toHaveStyle({ backgroundColor: "#DABDB8" });
    expect(hero.getByText(formatTitleDate(startsAt))).toBeOnTheScreen();
    expect(
      hero.getByRole("header", {
        name: `${formatStartTime(startsAt.toISOString())} · Reformer Pilates`,
      }),
    ).toBeOnTheScreen();
    expect(
      hero.getByText(`75 minutos · termina ${formatStartTime(endsAt.toISOString())}`),
    ).toBeOnTheScreen();
    // The block names the class, so the header above it is only the arrow.
    expect(within(screen.getByTestId("screen-top-bar")).queryByRole("header")).toBeNull();
  });

  // Audit CC-07 (C04): the phone column keeps its blocks 8 pt apart, not 12.
  it("keeps the blocks 8 pt apart on the phone", async () => {
    const { screen } = await openDetail({});

    expect(
      StyleSheet.flatten(screen.getByTestId("session-detail-scroll").props.contentContainerStyle),
    ).toMatchObject({ gap: 8 });
    // C04's 7 pt gap also stands between the back control and the hero: the
    // screen's 6 and the scroll's 2 pt top room make 8, not 12 + 2.
    expect(screen.getByTestId("session-detail-screen")).toHaveStyle({ gap: 6 });
    expect(
      StyleSheet.flatten(screen.getByTestId("session-detail-scroll").props.contentContainerStyle),
    ).toMatchObject({ paddingTop: 2 });
  });

  it("lists the Trainer, the Branch, the free places and the free-cancellation limit", async () => {
    const { screen } = await openDetail({});

    const table = screen.getByTestId("session-facts");
    expect(table).toHaveStyle({ backgroundColor: "transparent", borderRadius: 0 });
    expect(factValue(screen, "trainer").getByText("Instructora")).toBeOnTheScreen();
    expect(factValue(screen, "trainer").getByText("Emma Vargas")).toBeOnTheScreen();
    expect(factValue(screen, "trainer").queryByText("EV")).toBeNull();
    expect(factValue(screen, "branch").getByText("Centro")).toBeOnTheScreen();
    expect(factValue(screen, "places").getByText("3 lugares")).toBeOnTheScreen();
    const deadline = new Date(startsAt.getTime() - studioRules.cancellationWindowMinutes * 60_000);
    expect(
      factValue(screen, "cancel").getByText("Cancela y vuelve a tu plan hasta"),
    ).toBeOnTheScreen();
    // Board C04 (owner decision 344n): the day is a plain cacao label, with no box.
    expect(screen.getByTestId("session-hero-day")).toHaveStyle({
      color: "#6A4643",
      textTransform: "uppercase",
    });
    // Follow-up 334 (C04z): the deadline's date and time stay on one line; the
    // label beside it wraps instead (this replaces audit 8's wrapping value).
    const deadlineValue = factValue(screen, "cancel").getByText(/\d\d:\d\d$/);
    expect(deadlineValue).toHaveStyle({ flexShrink: 0 });
    expect(deadlineValue).toHaveProp("numberOfLines", 1);
    expect(factValue(screen, "cancel").getByText(formatDateTime(deadline))).toBeOnTheScreen();
  });

  // C04 (owner, 2026-12-25): the facts and «Sobre la clase» sit flush, with no line between.
  it("draws «Sobre la clase» flush under the facts", async () => {
    const { screen } = await openDetail({});

    expect(screen.getByTestId("session-about")).toHaveStyle({
      gap: 4,
      paddingHorizontal: 0,
      paddingVertical: 12,
    });
    expect(StyleSheet.flatten(screen.getByTestId("session-about").props.style)).not.toHaveProperty(
      "borderTopWidth",
    );
    expect(screen.getByTestId("session-fact-trainer")).toHaveStyle({
      paddingHorizontal: 0,
      paddingVertical: 11,
    });
    expect(
      screen.getByText("Clase de Pilates con Reformer, ideal para tonificar todo el cuerpo."),
    ).toHaveStyle({ fontFamily: "FiraSans_400Regular", fontSize: 16 });
  });

  it.each([
    [1, "1 lugar"],
    [0, "Llena"],
  ])("says %i free places as «%s»", async (availableSeats, label) => {
    const { screen } = await openDetail({}, 5, availableSeats);

    expect(factValue(screen, "places").getByText(label)).toBeOnTheScreen();
  });

  // Redesign round 2 (C04, 03Tr): no «Usarás 1 de tus N clases.» under the button.
  it("books with «Reservar esta clase» and no line about her classes", async () => {
    const { screen } = await openDetail({}, 25);

    expect(screen.getByRole("button", { name: "Reservar esta clase" })).toBeEnabled();
    // Audit (rule 1): opened from Reservar, the back control names it.
    expect(screen.getByRole("button", { name: "Volver a Reservar" })).toBeOnTheScreen();
    expect(screen.queryByText(/^Usarás/)).toBeNull();
    const footer = within(screen.getByTestId("session-footer"));
    // Redesign C04 (rule 27): the action ends the content, inside the scroll, not a white panel.
    expect(screen.getByTestId("session-footer")).not.toHaveStyle({ backgroundColor: "#FFFDFA" });
    expect(footer.getByRole("button", { name: "Reservar esta clase" })).toBeOnTheScreen();
  });

  // OQ-5 (a): «Usarás tu última clase.» only when nothing else is left, extras included.
  it("counts her live extra classes before calling it her last", async () => {
    const { screen } = await openDetail({
      "/api/v1/clients/current/subscription": () => {
        const view = subscription(4);
        return jsonResponse({ ...view, subscription: { ...view.subscription, extraClasses: 2 } });
      },
    });

    expect(screen.getByRole("button", { name: "Reservar esta clase" })).toBeEnabled();
    expect(screen.queryByText(/^Usarás/)).toBeNull();
  });

  it("says when the class takes her last class", async () => {
    const { screen } = await openDetail({}, 1);

    expect(screen.getByText("Usarás tu última clase.")).toBeOnTheScreen();
  });
});
