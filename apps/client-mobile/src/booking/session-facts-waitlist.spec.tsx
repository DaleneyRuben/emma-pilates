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
  it.each([true, false])("promises no notice (waitlist open: %s)", async (waitlistOpen) => {
    const screen = await render(
      <SessionFacts
        cancellationWindowMinutes={150}
        detail={detail}
        full
        waitlistOpen={waitlistOpen}
      />,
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
      <SessionFacts cancellationWindowMinutes={150} detail={detail} full hideBranch />,
    );

    expect(screen.queryByText("Sucursal")).toBeNull();
    expect(screen.queryByTestId("session-fact-branch")).toBeNull();
    expect(screen.getByText("Lugares")).toBeOnTheScreen();
  });
});

// Audit CC-04 (C04, C04b): compact rows (padding 9/14), labels in compacto,
// values in compacto-600, hairlines inset by 14.
describe("SessionFacts rows", () => {
  it("draws compact rows with inset hairlines", async () => {
    const screen = await render(
      <SessionFacts cancellationWindowMinutes={150} detail={detail} full waitlistOpen />,
    );

    const branch = screen.getByTestId("session-fact-branch");
    expect(branch).toHaveStyle({ paddingHorizontal: 14, paddingVertical: 9 });
    expect(branch).not.toHaveStyle({ minHeight: 48 });
    expect(screen.getByText("Sucursal")).toHaveStyle({
      fontFamily: "WorkSans_400Regular",
      fontSize: 14,
    });
    expect(screen.getByText("Centro")).toHaveStyle({
      fontFamily: "WorkSans_600SemiBold",
      fontSize: 14,
    });
    expect(screen.getByTestId("session-trainer-name")).toHaveStyle({ fontSize: 14 });
    expect(screen.getByText("Lugares")).toHaveStyle({
      fontFamily: "WorkSans_400Regular",
      fontSize: 14,
    });
    expect(screen.getAllByTestId("session-fact-divider")[0]).toHaveStyle({
      height: 1,
      marginHorizontal: 14,
    });
  });
});
