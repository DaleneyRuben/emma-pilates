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

// E4 (redesign-coverage, C04h): once the waitlist has closed, the full
// class no longer promises to tell her when a place frees up.
describe("SessionFacts on a full class", () => {
  it("promises the notice while the waitlist is open", async () => {
    const screen = await render(
      <SessionFacts cancellationWindowMinutes={150} detail={detail} full waitlistOpen />,
    );

    expect(screen.getByText("Te avisamos si se libera un lugar")).toBeOnTheScreen();
  });

  it("drops the promise once the waitlist has closed", async () => {
    const screen = await render(
      <SessionFacts cancellationWindowMinutes={150} detail={detail} full waitlistOpen={false} />,
    );

    expect(screen.queryByText("Te avisamos si se libera un lugar")).toBeNull();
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
    expect(screen.getByText("Te avisamos si se libera un lugar")).toHaveStyle({
      fontFamily: "WorkSans_400Regular",
      fontSize: 14,
    });
    expect(screen.getAllByTestId("session-fact-divider")[0]).toHaveStyle({
      height: 1,
      marginHorizontal: 14,
    });
  });
});
