import type { ClientEvaluationDto, EvaluationAvailabilityDto } from "@pilates/api-contracts";
import { fireEvent, render } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import {
  expectBetweenLines,
  expectButtonBlock,
  expectClosedCard,
  expectFlush,
} from "../block-test-support";
import { EvaluationBookingSection } from "./evaluation-booking-section";
import { PastEvaluations } from "./evaluation-card";
import { MovingBand, NoSlots } from "./evaluation-screen-parts";
import { openDays, SoleNutritionist } from "./evaluation-slot-picker";
import {
  availability as availabilityView,
  boliviaInstant,
  civilDateIn,
  upcomingEvaluation,
} from "./evaluation-test-support";
import { NextEvaluationCard } from "./next-evaluation-card";

const availability = availabilityView as unknown as EvaluationAvailabilityDto;
const evaluation = (overrides: Record<string, unknown> = {}) =>
  upcomingEvaluation(
    "evaluation-1",
    boliviaInstant(civilDateIn(4), "09:45"),
    overrides,
  ) as unknown as ClientEvaluationDto;

const section = (props: Partial<Parameters<typeof EvaluationBookingSection>[0]> = {}) => (
  <EvaluationBookingSection
    availability={availability}
    booked={false}
    days={openDays(availability)}
    failure={null}
    hasPlan
    moveNote={null}
    moving={null}
    offer={null}
    onPick={jest.fn()}
    onPlans={jest.fn()}
    onRetry={jest.fn()}
    {...props}
  />
);

const released = (moving: boolean) => (
  <NextEvaluationCard
    cancelWindow="2 h 30"
    evaluation={evaluation({ included: false, priceCentavos: 10_000, slotReleased: true })}
    moving={moving}
    onAttachReceipt={jest.fn()}
    onCancel={jest.fn()}
    onMove={jest.fn()}
    uploading={false}
  />
);

// Follow-up 344s, rule 2: the days and times are a closed card in every state.
describe("Evaluación's days and times", () => {
  it("closes the card while she books and while she moves one", async () => {
    const booking = await render(section());
    expectClosedCard(booking.getByTestId("evaluation-slot-card"));
    expect(booking.getByTestId("evaluation-slot-card")).toHaveStyle({ paddingVertical: 14 });
    await booking.unmount();

    const moving = await render(section({ booked: true, moving: evaluation() }));
    expectClosedCard(moving.getByTestId("evaluation-slot-card"));
  });

  it("closes «¿Otra evaluación?» once, folded or with every day", async () => {
    const screen = await render(section({ booked: true }));
    expectClosedCard(screen.getByTestId("evaluation-other"));

    await fireEvent.press(screen.getByRole("button", { name: "Ver más días" }));
    expectClosedCard(screen.getByTestId("evaluation-other"));
    expect(screen.getByTestId("evaluation-other")).toHaveStyle({
      paddingBottom: 14,
      paddingTop: 12,
    });
    const inside = StyleSheet.flatten(screen.getByTestId("evaluation-slot-card").props.style);
    expect(inside).toEqual({ gap: 10 });
  });

  it.each([
    ["without a Plan", { hasPlan: false }],
    ["with no open slot", { days: [] }],
    ["when the slots fail", { availability: null, days: [] }],
  ])("closes «¿Otra evaluación?» %s", async (_, props) => {
    const screen = await render(section({ booked: true, ...props }));

    expectClosedCard(screen.getByTestId("evaluation-other"));
  });
});

// Rule 1: «Elegir turno» is as wide as the cards; once she is choosing, the
// line about her payment has no button and keeps its lines (C13g, C13g2).
describe("Evaluación's released appointment", () => {
  it("draws the button's block without lines", async () => {
    const screen = await render(released(false));

    expectBetweenLines(screen.getByTestId("next-evaluation"));
    expectButtonBlock(screen.getByText("Tu pago de Bs 100 sigue vigente.").parent);
  });

  it("keeps the payment line between flush lines while she chooses", async () => {
    const screen = await render(released(true));

    expectBetweenLines(screen.getByText("Tu pago de Bs 100 sigue vigente.").parent);
  });
});

// Rule 3: what stays between lines starts and ends with them.
describe("Evaluación's blocks between lines", () => {
  it("keeps the Nutritionist flush", async () => {
    const screen = await render(<SoleNutritionist days={openDays(availability)} />);

    expectBetweenLines(screen.getByTestId("evaluation-nutritionist"));
  });

  it("keeps the rows of «Anteriores» flush", async () => {
    const screen = await render(
      <PastEvaluations evaluations={[evaluation()]} label={() => "Pagada"} />,
    );

    const row = screen.getByText(/Gabriela Rojas$/).parent;
    expectFlush(row);
    expectBetweenLines(row?.parent);
  });

  it("gives «Cambias tu cita…» 12 above and below", async () => {
    const screen = await render(<MovingBand evaluation={evaluation()} />);

    const band = screen.getByText(/^Cambias tu cita del /).parent;
    expectBetweenLines(band);
    expect(band).toHaveStyle({ paddingVertical: 12 });
  });

  it.each([false, true])("keeps the empty month flush (used: %s)", async (showUsed) => {
    const used = {
      ...availability,
      months: availability.months.map((month) => ({ ...month, status: "used" as const })),
    };
    const screen = await render(<NoSlots availability={used} showUsed={showUsed} />);

    expectBetweenLines(screen.getByText(/^(Ya usaste|No hay horarios)/).parent);
  });
});
