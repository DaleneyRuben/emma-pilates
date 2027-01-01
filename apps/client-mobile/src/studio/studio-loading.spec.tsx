import { render, within } from "@testing-library/react-native";

import { StudioLoading } from "./studio-loading";

// UI audit, CLI-004 (X-C-036): no rose card nor facts in two columns, which the screen does not have.
it("loads «El estudio» in its own shape: the branch, its two actions and the tips", async () => {
  const screen = await render(<StudioLoading />);
  const area = within(screen.getByRole("progressbar", { name: "Cargando el estudio" }));

  expect(area.getAllByTestId("skeleton-button")).toHaveLength(2);
  expect(area.getByTestId("skeleton-title")).toBeOnTheScreen();
  expect(area.getByTestId("skeleton-list")).toBeOnTheScreen();
  expect(area.queryByTestId("skeleton-main-card")).toBeNull();
  expect(area.queryByTestId("skeleton-facts")).toBeNull();
});
