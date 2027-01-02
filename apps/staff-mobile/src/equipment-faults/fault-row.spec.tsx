import type { EquipmentIssueDto } from "@pilates/api-contracts";
import { render } from "@testing-library/react-native";

import { reformerFault, resolvedFault } from "./equipment-faults-test-support";
import { FaultRow } from "./fault-row";
import { faultTitle } from "./fault-copy";

const open = reformerFault as EquipmentIssueDto;
const resolved = resolvedFault as EquipmentIssueDto;
const link = { color: "#93615D" };

// R11 (owner, 2027-01-01): no arrow; what opens is named in the links' rose.
describe("FaultRow", () => {
  it("names a fault that opens in the links' rose, as a button", async () => {
    const screen = await render(<FaultRow issue={open} onPress={jest.fn()} />);

    expect(screen.getByText(faultTitle(open))).toHaveStyle(link);
    expect(screen.getByRole("button")).toBeOnTheScreen();
  });

  it("keeps a fault that opens nothing in ink", async () => {
    const screen = await render(<FaultRow issue={resolved} />);

    expect(screen.getByText(faultTitle(resolved))).not.toHaveStyle(link);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("keeps the chosen fault's name white on its fill", async () => {
    const screen = await render(<FaultRow issue={open} onPress={jest.fn()} selected />);

    expect(screen.getByText(faultTitle(open))).not.toHaveStyle(link);
  });
});
