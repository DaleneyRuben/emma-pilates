import { render, within } from "@testing-library/react-native";
import type { ReactElement } from "react";

import {
  BookingsLoading,
  BrowseLoading,
  HistoryLoading,
  RecentHistoryLoading,
  RescheduleLoading,
  SessionDetailLoading,
} from "./booking-loading";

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

  it("C04a: draws the class's main card over its facts, with no drawings", async () => {
    const area = await loading(<SessionDetailLoading />, "Cargando clase");

    expect(area.getByTestId("skeleton-main-card")).toHaveStyle({ height: 176 });
    expect(area.getByTestId("skeleton-facts")).toBeOnTheScreen();
    expect(area.queryByTestId("skeleton-row")).toBeNull();
  });

  it("C05a: draws the next class's card, a title and two rows", async () => {
    const area = await loading(<BookingsLoading />, "Cargando reservas");

    expect(area.getByTestId("skeleton-main-card")).toHaveStyle({ height: 212 });
    expect(area.getByTestId("skeleton-title")).toBeOnTheScreen();
    expect(area.getAllByTestId("skeleton-row")).toHaveLength(2);
  });

  it("C05d2: draws the summary card and two months of two rows", async () => {
    const area = await loading(<HistoryLoading />, "Cargando historial");

    expect(area.getByTestId("skeleton-main-card")).toHaveStyle({ height: 92 });
    expect(area.getAllByTestId("skeleton-title")).toHaveLength(2);
    expect(area.getAllByTestId("skeleton-list")).toHaveLength(2);
    expect(area.getAllByTestId("skeleton-row")).toHaveLength(4);
  });

  it("05T: draws her last classes alone, with no summary card or months", async () => {
    const area = await loading(<RecentHistoryLoading />, "Cargando historial");

    expect(area.queryByTestId("skeleton-main-card")).toBeNull();
    expect(area.queryByTestId("skeleton-title")).toBeNull();
    expect(area.getAllByTestId("skeleton-row")).toHaveLength(3);
  });

  it("C06c: draws the other classes' title over three rows", async () => {
    const area = await loading(<RescheduleLoading />, "Cargando alternativas");

    expect(area.getByTestId("skeleton-title")).toBeOnTheScreen();
    expect(area.getAllByTestId("skeleton-row")).toHaveLength(3);
  });
});
