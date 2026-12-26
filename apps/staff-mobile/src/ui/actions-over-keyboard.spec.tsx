import type { DayOffDto, PaymentReviewDto } from "@pilates/api-contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render } from "@testing-library/react-native";
import type { ReactElement } from "react";

import { DaysOffRejectStep } from "../administrator/days-off-reject-step";
import { RefuseFreezeStep } from "../administrator/refuse-freeze-step";
import { ReviewRejectStep } from "../administrator/review-reject-step";
import { actionsShown, typeOverActions } from "./keyboard-test-support";

const payment = {
  amountDueCentavos: 47_600,
  clientName: "Sofía Guzmán",
  clientPhoto: null,
  kind: "plan",
  planName: "Paquete de 8 clases",
} as unknown as PaymentReviewDto;
const dayOff = {
  endsOn: "2026-12-29",
  nutritionistName: "Gabriela Rojas",
  startsOn: "2026-12-28",
} as DayOffDto;

const steps: [string, string, string, ReactElement][] = [
  [
    "a payment",
    "review-reject",
    "review-reject-actions",
    <ReviewRejectStep
      failureRow={null}
      fetcher={jest.fn()}
      key="payment"
      onReject={jest.fn()}
      payment={payment}
      submitting={false}
    />,
  ],
  [
    "days off",
    "days-off-reject",
    "days-off-reject-actions",
    <DaysOffRejectStep
      busy={false}
      dayOff={dayOff}
      failure={null}
      key="days-off"
      onReject={jest.fn()}
    />,
  ],
  [
    "a pause",
    "refuse-freeze",
    "refuse-freeze-actions",
    <RefuseFreezeStep
      busy={false}
      error={null}
      firstName="Sofía"
      header={null}
      key="pause"
      onRefuse={jest.fn()}
    />,
  ],
];

// Audit 5-09: on the iPhone the keyboard hid «Confirmar rechazo» while the
// reason was written, and the form could not scroll to it.
describe("The button of a rejection over the keyboard", () => {
  afterEach(async () => {
    await cleanup();
    jest.restoreAllMocks();
  });

  it.each(steps)(
    "shows it while the reason for %s is written",
    async (_of, form, actions, step) => {
      const screen = await render(
        <QueryClientProvider client={new QueryClient()}>{step}</QueryClientProvider>,
      );

      expect(await typeOverActions(screen.getByTestId(`${form}-scroll`), actions)).toBe(
        actionsShown,
      );
    },
  );
});
