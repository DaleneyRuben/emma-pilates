import { render, within } from "@testing-library/react-native";

import { expectBetweenLines, expectClosedCard } from "../block-test-support";
import { EvaluationLoading } from "./evaluation-loading";

const hidden = { includeHiddenElements: true };

// C13a: the evaluation screen loads in its own shape, not as a list.
describe("Evaluación nutricional while it loads", () => {
  it("draws the offer, the nutritionist, a title and the days and times card", async () => {
    const screen = await render(<EvaluationLoading />);
    const area = within(screen.getByRole("progressbar", { name: "Cargando evaluaciones" }));

    expect(area.getAllByTestId("skeleton-disc-row")).toHaveLength(2);
    expect(area.getByTestId("skeleton-title")).toBeOnTheScreen();
    expect(area.getAllByTestId("evaluation-loading-day", hidden)).toHaveLength(6);
    expect(area.getAllByTestId("evaluation-loading-slot", hidden)).toHaveLength(3);
    expect(area.queryByTestId("skeleton-row")).toBeNull();
  });

  // Follow-up 344s: the bones stand in the blocks the loaded screen draws.
  it("closes the days and times card and keeps the rest between flush lines", async () => {
    const screen = await render(<EvaluationLoading />);

    expectClosedCard(screen.getByTestId("evaluation-loading-slots", hidden));
    // C13a (audit 1-87): the Nutritionist hangs from the offer's line.
    const [offer, nutritionist] = screen.getAllByTestId("skeleton-card", hidden);
    expectBetweenLines(offer);
    expect(nutritionist).toHaveStyle({ borderTopWidth: 0, marginTop: -10 });
  });
});
