import { render, within } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { expectButtonBlock } from "../block-test-support";
import { EvaluationBookingSection } from "./evaluation-booking-section";

function section(booked: boolean) {
  return (
    <EvaluationBookingSection
      availability={null}
      booked={booked}
      days={[]}
      failure={null}
      hasPlan
      moveNote={null}
      moving={null}
      offer={null}
      onPick={() => undefined}
      onPlans={() => undefined}
      onRetry={() => undefined}
    />
  );
}

// C13a3 / 13Ta: under «Reserva tu evaluación» the slots' failure stands on the
// ground with the soft 56 pt disc, its button as wide as the cards (344s). C13k3: inside «¿Otra evaluación?» the
// same soft disc, with no second card.
describe("Evaluation slots failure", () => {
  it("draws the failure on the ground under «Reserva tu evaluación»", async () => {
    const screen = await render(section(false));

    expectButtonBlock(screen.getByTestId("query-failure"));
    expect(screen.getByTestId("query-failure-disc")).toHaveStyle({
      backgroundColor: "#EFE1DD",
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
