import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render as baseRender } from "@testing-library/react-native";
import type { ReactElement } from "react";

import { SessionFacts } from "./session-facts";

const render = (element: ReactElement) =>
  baseRender(<QueryClientProvider client={new QueryClient()}>{element}</QueryClientProvider>);

const detail = {
  availableSeats: 0,
  branch: { name: "Centro" },
  capacity: 12,
  startsAt: "2099-11-02T12:00:00.000Z",
  trainerName: "Emma Vargas",
  trainerPhoto: null,
};

// Redesign round 2 (C04b–C04h): a full class has no waitlist promise row,
// open or closed; the footer's button says what she can do.
describe("SessionFacts on a full class", () => {
  it("promises no notice", async () => {
    const screen = await render(
      <SessionFacts paidPlan cancellationWindowMinutes={150} detail={detail} full />,
    );

    expect(screen.queryByText("Te avisamos si se libera un lugar")).toBeNull();
    expect(screen.queryByTestId("session-fact-waitlist")).toBeNull();
  });
});

// 03Tr, 04Tz: beside Reservar's list the branch pill already names the
// Branch, so the panel's facts leave the «Sucursal» row out (one fact once).
describe("SessionFacts beside the list", () => {
  it("leaves the Branch out when the list already names it", async () => {
    const screen = await render(
      <SessionFacts paidPlan cancellationWindowMinutes={150} detail={detail} full hideBranch />,
    );

    expect(screen.queryByText("Sucursal")).toBeNull();
    expect(screen.queryByTestId("session-fact-branch")).toBeNull();
    expect(screen.getByText("Lugares")).toBeOnTheScreen();
  });
});

// C04, C04b (1.7.0): compact rows flush with their lines (padding 11/0), labels
// in compacto, values in compacto-600.
describe("SessionFacts rows", () => {
  it("draws compact rows flush with their hairlines", async () => {
    const screen = await render(
      <SessionFacts paidPlan cancellationWindowMinutes={150} detail={detail} full />,
    );

    const branch = screen.getByTestId("session-fact-branch");
    expect(branch).toHaveStyle({ paddingHorizontal: 0, paddingVertical: 11 });
    expect(branch).not.toHaveStyle({ minHeight: 48 });
    expect(screen.getByText("Sucursal")).toHaveStyle({
      fontFamily: "FiraSans_400Regular",
      fontSize: 14,
    });
    expect(screen.getByText("Centro")).toHaveStyle({
      fontFamily: "FiraSans_500Medium",
      fontSize: 14,
    });
    expect(screen.getByTestId("session-trainer-name")).toHaveStyle({ fontSize: 14 });
    expect(screen.getByText("Lugares")).toHaveStyle({
      fontFamily: "FiraSans_400Regular",
      fontSize: 14,
    });
    const divider = screen.getAllByTestId("session-fact-divider")[0];
    expect(divider).toHaveStyle({ height: 1 });
    expect(divider).not.toHaveStyle({ marginHorizontal: 14 });
  });
});
