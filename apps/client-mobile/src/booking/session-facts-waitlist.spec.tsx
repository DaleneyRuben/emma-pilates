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
