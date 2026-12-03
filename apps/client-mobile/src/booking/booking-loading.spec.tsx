import { render, within } from "@testing-library/react-native";
import type { ReactElement } from "react";

import { BrowseLoading, SessionDetailLoading } from "./booking-loading";

async function loading(element: ReactElement, label: string) {
  const screen = await render(element);
  return within(screen.getByRole("progressbar", { name: label }));
}

// The booking boards' own loading shapes (data-c="cargando").
describe("booking loading shapes", () => {
  it("C03a: draws the day's title and count over four rows", async () => {
    const area = await loading(<BrowseLoading />, "Cargando clases");

    expect(area.getByTestId("browse-loading-title")).toHaveStyle({
      justifyContent: "space-between",
      marginTop: 6,
    });
    expect(area.getAllByTestId("skeleton-row")).toHaveLength(4);
  });

  it("C04a: draws the class's main card over three rows", async () => {
    const area = await loading(<SessionDetailLoading />, "Cargando clase");

    expect(area.getByTestId("skeleton-main-card")).toHaveStyle({ height: 176 });
    expect(area.getAllByTestId("skeleton-row")).toHaveLength(3);
  });
});
