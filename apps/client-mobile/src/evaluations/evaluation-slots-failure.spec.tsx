import { render, within } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { EvaluationBookingSection } from "./evaluation-booking-section";

function section(booked: boolean) {
  return (
    <EvaluationBookingSection
      availability={null}
      booked={booked}
      days={[]}
      failure={null}
      hasPlan
      moving={null}
      offer={null}
      onPick={() => undefined}
      onPlans={() => undefined}
      onRetry={() => undefined}
      onStopMoving={() => undefined}
    />
  );
}

// C13a3 / 13Ta: under «Reserva tu evaluación» the slots' failure stands in a
// white card with the soft 56 pt disc. C13k3: inside «¿Otra evaluación?» the
// same soft disc, with no second card.
describe("Evaluation slots failure", () => {
  it("draws the failure in its own card under «Reserva tu evaluación»", async () => {
    const screen = await render(section(false));

    expect(screen.getByTestId("query-failure")).toHaveStyle({
      backgroundColor: "#FFFBFB",
      paddingHorizontal: 18,
      paddingVertical: 20,
    });
    expect(screen.getByTestId("query-failure-disc")).toHaveStyle({
      backgroundColor: "#FEF6F2",
      height: 56,
    });
  });

  it("draws the failure bare inside «¿Otra evaluación?»", async () => {
    const screen = await render(section(true));

    const card = within(screen.getByTestId("evaluation-other"));
    const block = StyleSheet.flatten(card.getByTestId("query-failure").props.style);
    expect(block).not.toHaveProperty("backgroundColor");
    expect(card.getByTestId("query-failure-disc")).toHaveStyle({ height: 56 });
  });
});
