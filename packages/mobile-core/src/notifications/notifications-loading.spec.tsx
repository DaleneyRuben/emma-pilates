import { render, within } from "@testing-library/react-native";

import { NotificationsLoading } from "./notifications-loading";

// C19e: a section title over each of two cards of notification rows.
describe("Notificaciones while they load", () => {
  it("draws two titled cards of rows with 40 pt discs", async () => {
    const screen = await render(<NotificationsLoading />);
    const area = within(screen.getByRole("progressbar", { name: "Cargando notificaciones" }));

    expect(area.getAllByTestId("notifications-loading-title")).toHaveLength(2);
    expect(area.getAllByTestId("skeleton-list")).toHaveLength(2);
    expect(area.getAllByTestId("skeleton-disc-row")).toHaveLength(5);
    expect(area.queryByTestId("skeleton-row")).toBeNull();
  });
});
