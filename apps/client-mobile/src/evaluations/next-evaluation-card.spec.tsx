import type { ClientEvaluationDto } from "@pilates/api-contracts";
import { render, within } from "@testing-library/react-native";
import { textVariants } from "@pilates/mobile-core";

import { NextEvaluationCard } from "./next-evaluation-card";
import { boliviaInstant, civilDateIn, upcomingEvaluation } from "./evaluation-test-support";

const included = upcomingEvaluation("evaluation-1", boliviaInstant(civilDateIn(4), "09:45"));

function draw(evaluation: unknown, secondary = false) {
  return render(
    <NextEvaluationCard
      evaluation={evaluation as ClientEvaluationDto}
      moving={false}
      onAttachReceipt={jest.fn()}
      onCancel={jest.fn()}
      onMove={jest.fn()}
      secondary={secondary}
      uploading={false}
    />,
  );
}

// Audit CF-10 (C15, 15T, lote 5 «Tarjeta de la cita»): the lead on a label,
// then the hour large with the short day beside it, and a 14 pt person line.
describe("NextEvaluationCard appointment", () => {
  it("draws the hero's lead on a white label and the hour before the day", async () => {
    const screen = await draw(included);

    const block = within(screen.getByTestId("next-evaluation"));
    expect(screen.getByTestId("evaluation-lead")).toHaveStyle({
      backgroundColor: "#FFFBFB",
      borderColor: "#FFFBFB",
    });
    expect(block.getByText("Tu cita · en 4 días")).toHaveStyle(textVariants.pastilla);
    expect(block.getByText("09:45")).toHaveStyle({
      fontFamily: textVariants["hora-grande"].fontFamily,
      fontSize: 48,
    });
    expect(block.getByText(/^[A-ZÁÉ][a-zé]{2} \d+ [a-z]{3}$/)).toHaveStyle({
      fontFamily: textVariants["titulo-lista"].fontFamily,
      fontSize: 18,
    });
    expect(block.getByText("Gabriela Rojas · Centro · 45 min")).toHaveStyle({ fontSize: 14 });
  });

  it("outlines the later appointment's lead and draws its hour at 34 pt", async () => {
    const screen = await draw(included, true);

    expect(screen.getByTestId("evaluation-lead")).toHaveStyle({
      backgroundColor: "#FFFBFB",
      borderColor: "#CDA697",
    });
    expect(within(screen.getByTestId("next-evaluation")).getByText("09:45")).toHaveStyle({
      fontSize: 34,
    });
  });
});
