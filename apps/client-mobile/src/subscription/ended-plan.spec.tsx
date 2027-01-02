import type { ClientSubscriptionDto } from "@pilates/api-contracts";
import { illustrations, WideScreens } from "@pilates/mobile-core";
import { fireEvent, render, within } from "@testing-library/react-native";
import { Dimensions } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { EndedPlan } from "./ended-plan";

jest.mock("../ui/back-label", () => ({ useBackLabel: () => "Inicio" }));

const insets = { bottom: 34, left: 0, right: 0, top: 46 };
const frame = { height: 844, width: 390, x: 0, y: 0 };
const hidden = { includeHiddenElements: true };

const ended = {
  status: "expired",
  subscription: {
    id: "subscription-1",
    planName: "8 clases",
    originalClassAllowance: 8,
    remainingClassAllowance: 6,
    startsOn: "2026-10-27",
    endsOn: "2026-11-25",
  },
} as ClientSubscriptionDto;

function open(
  view: Partial<ClientSubscriptionDto> = {},
  props: { packagesFromPriceCentavos?: number | null; recommendation?: string | null } = {},
) {
  const onPlans = jest.fn();
  const data = { ...ended, ...view } as ClientSubscriptionDto;
  return render(
    <SafeAreaProvider initialMetrics={{ frame, insets }}>
      <WideScreens>
        <EndedPlan
          data={data}
          onBack={jest.fn()}
          onPlans={onPlans}
          packagesFromPriceCentavos={56_000}
          recommendation="2 clases por semana"
          subscription={data.subscription!}
          {...props}
        />
      </WideScreens>
    </SafeAreaProvider>,
  ).then((screen) => ({ onPlans, screen }));
}

function window(width: number, height: number, fontScale = 1) {
  jest.spyOn(Dimensions, "get").mockReturnValue({ fontScale, height, scale: 2, width });
}

/** The rows of «Último plan», in order. */
const rows = (screen: Awaited<ReturnType<typeof open>>["screen"], name: string) =>
  within(screen.getByTestId(`detail-rows-Último plan · ${name}`))
    .getAllByText(/./)
    .map((text) => (text.props.children as string).replaceAll("\u00a0", " "));

describe("Mi plan once the plan ended", () => {
  beforeEach(() => window(390, 844));
  afterEach(() => jest.restoreAllMocks());

  it("invites her to the next plan first, then says what the last one was", async () => {
    const { onPlans, screen } = await open();

    const head = within(screen.getByTestId("subscription-hero"));
    expect(head.getByText("Mi plan")).toBeOnTheScreen();
    expect(head.getByRole("header", { name: "Elige tu próximo plan" })).toBeOnTheScreen();
    expect(head.getByLabelText("Paquetes desde Bs 560.")).toBeOnTheScreen();
    expect(screen.getByText("Último plan · 8 clases")).toBeOnTheScreen();
    expect(rows(screen, "8 clases")).toEqual([
      "Venció",
      "mié 25 nov",
      "Clases disponibles",
      "0 de 8",
      "Recomendado",
      "2 clases por semana",
      "Empezó",
      "mar 27 oct",
    ]);
    expect(screen.queryByText(/15 %/)).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Comprar un plan" }));
    expect(onPlans).toHaveBeenCalledTimes(1);
  });

  it("draws the ball on its mat, for the eye alone", async () => {
    const { screen } = await open();

    expect(screen.queryByTestId("ended-plan-figure")).toBeNull();
    const figure = screen.getByTestId("ended-plan-figure", hidden);
    expect(figure).toHaveProp("source", illustrations.ballAndMat);
    expect(figure).toHaveStyle({ height: 216, right: 0, top: 52, width: 216 });
  });

  it("keeps the founder's 15 % under the button while there is time", async () => {
    const { screen } = await open({ founderRenewalDeadline: "2026-12-03" });

    expect(
      screen.getByText(
        "Tu próximo plan debe empezar el jue 3 dic o antes para mantener tu 15 % de descuento.",
      ),
    ).toBeOnTheScreen();
  });

  it("says a voided purchase instead of the end", async () => {
    const { screen } = await open({ voidedOn: "2026-12-04" });

    expect(rows(screen, "8 clases").slice(0, 2)).toEqual(["Compra anulada", "vie 4 dic"]);
    expect(screen.queryByText("Venció")).toBeNull();
  });

  it("leaves out an unknown price and a plan no longer sold", async () => {
    const { screen } = await open({}, { packagesFromPriceCentavos: null, recommendation: null });

    expect(screen.queryByText(/Paquetes/)).toBeNull();
    expect(screen.queryByText("Recomendado")).toBeNull();
  });

  it("names a guest's pass «Clase de invitada»", async () => {
    const { screen } = await open(
      {
        subscription: {
          ...ended.subscription!,
          guestPass: { usedClassStartsAt: null },
          originalClassAllowance: 1,
          planName: "Pase de invitada",
        },
      },
      { recommendation: null },
    );

    expect(rows(screen, "Clase de invitada")).toContain("0 de 1");
    expect(screen.queryByText(/Pase/)).toBeNull();
  });

  it.each([
    ["at 320 pt", 320, 568, 1],
    ["with large type", 390, 844, 1.3],
  ])("puts the price over the button %s", async (_, width, height, fontScale) => {
    window(width, height, fontScale);
    const { screen } = await open();

    expect(within(screen.getByTestId("subscription-hero")).queryByText(/Paquetes/)).toBeNull();
    expect(
      within(screen.getByTestId("subscription-purchase")).getByText("Paquetes desde Bs 560."),
    ).toHaveStyle({ textAlign: "center" });
  });

  it("stands the last plan beside the invitation on a tablet on its side", async () => {
    window(1194, 834);
    const { screen } = await open();

    const more = within(screen.getByTestId("mi-plan-more"));
    expect(more.getByText("Último plan · 8 clases")).toBeOnTheScreen();
    expect(more.queryByText("Comprar un plan")).toBeNull();
    expect(screen.getByTestId("ended-plan-figure", hidden)).toHaveProp(
      "source",
      illustrations.ballAndMat,
    );
  });
});
