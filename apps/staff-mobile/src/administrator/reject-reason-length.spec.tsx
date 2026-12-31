import type { DayOffDto, PaymentReviewDto } from "@pilates/api-contracts";
import { clearMobileQueryCache, MobileQueryProvider } from "@pilates/mobile-core";
import { cleanup, render } from "@testing-library/react-native";

import { routeFetcher } from "../test-support";
import { request, soldPayment } from "./admin-reviews-fixtures";
import { DaysOffRejectStep } from "./days-off-reject-step";
import { ReviewRejectStep } from "./review-reject-step";

// The API takes a reason of 1 to 300 characters and answers a longer one with a failure.
describe("the reason of a rejection", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("stops at 300 characters for a payment", async () => {
    const screen = await render(
      <MobileQueryProvider>
        <ReviewRejectStep
          failureRow={null}
          fetcher={routeFetcher({})}
          onReject={jest.fn()}
          payment={soldPayment as unknown as PaymentReviewDto}
          submitting={false}
        />
      </MobileQueryProvider>,
    );
    expect(screen.getByTestId("review-reject-reason")).toHaveProp("maxLength", 300);
  });

  it("stops at 300 characters for days off", async () => {
    const screen = await render(
      <DaysOffRejectStep
        busy={false}
        dayOff={request as unknown as DayOffDto}
        failure={null}
        onReject={jest.fn()}
      />,
    );
    expect(screen.getByLabelText("Motivo para Gabriela")).toHaveProp("maxLength", 300);
  });
});
