import { act, render as baseRender, screen } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ComponentProps } from "react";

import { SessionFacts } from "./session-facts";

const now = new Date("2026-11-27T19:00:00.000Z"); // vie 27 nov, 15:00 in Bolivia
const minute = 60_000;
const startingIn = (minutes: number) => ({
  availableSeats: 5,
  branch: { name: "Achumani" },
  capacity: 8,
  startsAt: new Date(now.getTime() + minutes * minute).toISOString(),
  trainerName: "Daniela Ortiz",
});

const show = (props: Partial<ComponentProps<typeof SessionFacts>>) =>
  baseRender(
    <QueryClientProvider client={new QueryClient()}>
      <SessionFacts
        booked={false}
        canBook
        cancellationWindowMinutes={150}
        detail={startingIn(120)}
        full={false}
        guest={false}
        paidPlan
        {...props}
      />
    </QueryClientProvider>,
  );

const spent = "Si cancelas, se descuenta la clase";
const guestLost = "Si cancelas, pierdes tu clase de invitada";
const nothing = () => expect(screen.queryByTestId("session-fact-cancel")).toBeNull();

// Idea 18 (owner, 2026-12-23): once the free cancellation is over, the class
// says what a cancel costs, before booking it and while it is booked.
describe("The facts of a class past its free cancellation", () => {
  beforeEach(() => {
    // The suite keeps real timers by default; here the limit passes by timer.
    jest.useFakeTimers({ doNotFake: [], now });
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it("says the class is spent, before booking and while booked", async () => {
    const { unmount } = await show({});
    expect(screen.getByText(spent)).toHaveStyle({ fontSize: 14 });
    await unmount();

    // Her own booking may have filled the class.
    await show({ booked: true, canBook: false, full: true });
    expect(screen.getByText(spent)).toBeOnTheScreen();
  });

  it("tells a guest she loses her guest class", async () => {
    await show({ guest: true, paidPlan: false });

    expect(screen.getByText(guestLost)).toBeOnTheScreen();
    expect(screen.queryByText(spent)).toBeNull();
  });

  it("follows the studio's own limit", async () => {
    await show({ cancellationWindowMinutes: 60 });

    expect(screen.getByText("Cancela y vuelve a tu plan hasta")).toBeOnTheScreen();
    expect(screen.queryByText(spent)).toBeNull();
  });

  it("changes by itself when the limit passes with the class open", async () => {
    await show({ detail: startingIn(151) });
    expect(screen.getByText("Cancela y vuelve a tu plan hasta")).toBeOnTheScreen();

    await act(async () => {
      jest.advanceTimersByTime(minute);
    });

    expect(screen.getByText(spent)).toBeOnTheScreen();
    expect(screen.queryByText("Cancela y vuelve a tu plan hasta")).toBeNull();
  });

  it("keeps the limit of a class a month away", async () => {
    await show({ detail: startingIn(30 * 24 * 60) });
    await act(async () => {
      jest.advanceTimersByTime(minute);
    });

    expect(screen.getByText("Cancela y vuelve a tu plan hasta")).toBeOnTheScreen();
  });

  it("says nothing once the class starts, which nobody can cancel", async () => {
    await show({ booked: true, detail: startingIn(1) });
    expect(screen.getByText(spent)).toBeOnTheScreen();

    await act(async () => {
      jest.advanceTimersByTime(minute);
    });

    nothing();
  });

  it.each([
    ["a full class she did not book", { full: true }],
    ["a client without a plan", { canBook: false, paidPlan: false }],
    ["a guest whose pass is over", { canBook: false, guest: true, paidPlan: false }],
    ["a plan with no class left", { canBook: false }],
    ["a plan not read yet", { paidPlan: undefined }],
    ["a limit not read yet, or a class she cannot book", { cancellationWindowMinutes: undefined }],
  ])("says nothing for %s", async (_name, props) => {
    await show(props);

    nothing();
  });
});
