import { render } from "@testing-library/react-native";

import { StaffTabIcon } from "./staff-tab-icon";

// Follow-up 375: the boards draw every tab icon alike, open or closed.
it("draws a tab icon at the boards' size and stroke", async () => {
  const screen = await render(<StaffTabIcon color="#4A4A4A" name="home" />);

  const icon = screen.getByTestId("staff-tab-icon-home", { includeHiddenElements: true });
  expect(icon).toHaveProp("strokeWidth", 1.7);
  expect(icon).toHaveProp("width", 22);
});
