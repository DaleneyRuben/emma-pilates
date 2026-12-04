import { render } from "@testing-library/react-native";
import { WideScreens } from "@pilates/mobile-core";
import { Dimensions, StyleSheet } from "react-native";

import { PlanRenewalHero } from "./plan-renewal-hero";

const plan = {
  id: "plan-1",
  name: "Trimestral 36 clases",
  classAllowance: 36,
  durationDays: 90,
  weeklyClassCap: 3,
  priceCentavos: 90_000,
  listPriceCentavos: 100_000,
} as Parameters<typeof PlanRenewalHero>[0]["plan"];

function draw(width: number) {
  jest.spyOn(Dimensions, "get").mockReturnValue({ fontScale: 1, height: 1194, scale: 2, width });
  return render(
    <WideScreens>
      <PlanRenewalHero onRenew={jest.fn()} plan={plan} />
    </WideScreens>,
  );
}

const flat = (node: { props: { style?: unknown } }) =>
  StyleSheet.flatten(node.props.style as never) as Record<string, unknown>;

// Audit CE-11 (C08r vs 08Tr): the tablet's renewal card has more room.
describe("PlanRenewalHero", () => {
  afterEach(() => jest.restoreAllMocks());

  it("keeps the phone's padding and gaps (C08r)", async () => {
    const screen = await draw(390);

    expect(flat(screen.getByTestId("plan-renewal-plan-1"))).toMatchObject({
      paddingBottom: 16,
      paddingLeft: 20,
      paddingRight: 18,
      paddingTop: 20,
    });
    expect(flat(screen.getByTestId("plan-renewal-foot"))).toMatchObject({
      gap: 12,
      marginTop: 8,
    });
    expect(screen.getByTestId("plan-renew-plan-1")).toHaveStyle({ paddingHorizontal: 16 });
  });

  it("gives the card, the price row and the button more room on a tablet (08Tr)", async () => {
    const screen = await draw(834);

    expect(flat(screen.getByTestId("plan-renewal-plan-1"))).toMatchObject({
      paddingBottom: 20,
      paddingLeft: 24,
      paddingRight: 24,
      paddingTop: 22,
    });
    expect(flat(screen.getByTestId("plan-renewal-foot"))).toMatchObject({
      gap: 16,
      marginTop: 10,
    });
    expect(screen.getByTestId("plan-renew-plan-1")).toHaveStyle({ paddingHorizontal: 22 });
  });
});
