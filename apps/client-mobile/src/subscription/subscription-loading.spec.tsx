import { render, within } from "@testing-library/react-native";
import type { ReactElement } from "react";

import { expectBetweenLines, expectButtonBlock } from "../block-test-support";
import { FreezePlanLoading, SubscriptionLoading } from "./subscription-loading";

const hidden = { includeHiddenElements: true };

async function loading(element: ReactElement, label: string) {
  const screen = await render(element);
  return within(screen.getByRole("progressbar", { name: label }));
}

describe("Mi plan loading shapes", () => {
  it("C12l: the plan's card, the renew card, a title and the facts", async () => {
    const area = await loading(<SubscriptionLoading />, "Cargando plan");

    expect(area.getByTestId("skeleton-main-card")).toHaveStyle({ height: 158 });
    expect(area.getByTestId("subscription-loading-renew")).toBeOnTheScreen();
    expect(area.getByTestId("skeleton-button")).toBeOnTheScreen();
    expect(area.getByTestId("skeleton-title")).toBeOnTheScreen();
    expect(area.getAllByTestId("subscription-loading-fact", hidden)).toHaveLength(2);
    expect(area.queryByTestId("skeleton-row")).toBeNull();
  });

  // Follow-up 344s: the bones stand in the blocks the loaded screen draws.
  it("C12l: the button without lines and the facts between flush ones", async () => {
    const area = await loading(<SubscriptionLoading />, "Cargando plan");

    expectButtonBlock(area.getByTestId("subscription-loading-renew"));
    expectBetweenLines(area.getByTestId("skeleton-card"));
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
