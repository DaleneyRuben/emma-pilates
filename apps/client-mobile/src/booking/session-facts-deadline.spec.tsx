import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render as baseRender, within } from "@testing-library/react-native";
import type { ReactElement } from "react";
import { StyleSheet } from "react-native";

import { SessionFacts } from "./session-facts";

const render = (element: ReactElement) =>
  baseRender(<QueryClientProvider client={new QueryClient()}>{element}</QueryClientProvider>);

const detail = {
  availableSeats: 4,
  branch: { name: "Centro" },
  capacity: 12,
  startsAt: "2099-11-02T12:00:00.000Z",
  trainerName: "Emma Vargas",
};

// Follow-up 334 (C04z, 04Tz): the deadline's date and time stay on one line;
// the label beside it yields the room and wraps instead.
describe("The cancellation deadline row", () => {
  it("keeps the date and time on one line", async () => {
    const screen = await render(
      <SessionFacts paidPlan cancellationWindowMinutes={150} detail={detail} full={false} />,
    );
    const row = screen.getByTestId("session-fact-cancel");
    const [label, value] = within(row).getAllByText(/./);

    expect(label).toHaveTextContent("Cancela y vuelve a tu plan hasta");
    expect(value!.props.numberOfLines).toBe(1);
    expect(StyleSheet.flatten(value!.props.style)).toMatchObject({ flexShrink: 0 });
    expect(StyleSheet.flatten(value!.props.style).flex).toBeUndefined();
  });

  it("lets the other values wrap", async () => {
    const screen = await render(
      <SessionFacts paidPlan cancellationWindowMinutes={150} detail={detail} full={false} />,
    );
    const [, value] = within(screen.getByTestId("session-fact-branch")).getAllByText(/./);

    expect(value!.props.numberOfLines).toBeUndefined();
  });
});
