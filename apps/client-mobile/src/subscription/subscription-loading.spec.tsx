import { render, within } from "@testing-library/react-native";
import type { ReactElement } from "react";

import { SubscriptionLoading } from "./subscription-loading";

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
});
