import { render } from "@testing-library/react-native";

import { PayGroupRows } from "./pay-group-rows";
import { payGroups } from "./pay-groups";

const rows = (lines: Parameters<typeof payGroups>[0]) =>
  render(<PayGroupRows groups={payGroups(lines)} onOpen={() => undefined} />);

// Test session (item 12): a monthly salary's statement said «Toca un grupo
// para ver cada clase con su fecha», which only fits a Trainer's classes.
describe("the hint under a statement's groups", () => {
  it("names the classes for a Trainer", async () => {
    const screen = await rows([{ kind: "class", detail: "3 clientas", amountCentavos: 6_500 }]);

    expect(screen.getByText("Toca un grupo para ver cada clase con su fecha.")).toBeOnTheScreen();
  });

  it("names the Evaluations for a Nutritionist", async () => {
    const screen = await rows([
      { kind: "evaluation", detail: "mar 3 nov · Carla Rivas", amountCentavos: 5_000 },
    ]);

    expect(
      screen.getByText("Toca un grupo para ver cada evaluación con su fecha."),
    ).toBeOnTheScreen();
  });

  it("says nothing for a monthly salary", async () => {
    const screen = await rows([
      { kind: "base", detail: "Sueldo mensual", amountCentavos: 280_000 },
    ]);

    expect(screen.queryByText(/Toca un grupo/)).toBeNull();
  });
});
