import { render, within } from "@testing-library/react-native";
import type { ReactElement } from "react";

import { expectOpenBlock } from "../block-test-support";
import {
  FreezePlanLoading,
  SubscriptionLoading,
  SubscriptionRowsLoading,
} from "./subscription-loading";

const hidden = { includeHiddenElements: true };

async function loading(element: ReactElement, label: string) {
  const screen = await render(element);
  return within(screen.getByRole("progressbar", { name: label }));
}

describe("Mi plan loading shapes", () => {
  it("C12l: the name, the ring and the button", async () => {
    const area = await loading(<SubscriptionLoading />, "Cargando plan");

    expect(area.getByTestId("subscription-loading-name", hidden)).toHaveStyle({ width: 250 });
    expect(area.getByTestId("plan-ring-track", hidden)).toBeTruthy();
    expect(area.queryByTestId("plan-ring-arc", hidden)).toBeNull();
    expect(area.getByTestId("skeleton-button")).toBeOnTheScreen();
  });

  // Follow-up 344s: the bones stand in the blocks the loaded screen draws.
  it("C12l: the rows on the ground", async () => {
    const screen = await render(<SubscriptionRowsLoading />);

    expectOpenBlock(screen.getByTestId("skeleton-card"));
    expect(screen.getAllByTestId("subscription-loading-row", hidden)).toHaveLength(2);
  });

  it("C12o: the notice, a calendar of days, the field card and the button", async () => {
    const area = await loading(<FreezePlanLoading />, "Cargando plan");

    expect(area.getByTestId("freeze-loading-notice", hidden)).toHaveStyle({ height: 58 });
    expect(area.getByTestId("freeze-loading-month", hidden)).toHaveStyle({ width: 170 });
    expect(area.getAllByTestId("freeze-loading-day", hidden)).toHaveLength(35);
    expect(area.getByTestId("skeleton-field")).toBeOnTheScreen();
    expect(area.getByTestId("skeleton-button")).toBeOnTheScreen();
  });
});
