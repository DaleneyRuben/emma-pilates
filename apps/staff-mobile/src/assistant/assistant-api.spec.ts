import { answering, onlyCall } from "../test-support/api-calls";
import { AssistantApiError, createAssistantApi } from "./assistant-api";

// Redesign round 2 (P0C item 4): the front desk's new calls.
describe("Assistant API, round two", () => {
  it("cancels a booking late, spending the class (E-R13)", async () => {
    const fetcher = answering(204);

    await createAssistantApi(fetcher).cancelBookingLate("booking-1");

    expect(onlyCall(fetcher)).toEqual({
      path: "/api/v1/bookings/booking-1/late-cancellation",
      method: "POST",
      body: undefined,
    });
  });

  it("marks and undoes «Llegó» (E-H12)", async () => {
    const marked = answering(200, { arrivedAt: "2026-12-10T12:02:00.000Z" });
    await expect(createAssistantApi(marked).recordArrival("booking-1")).resolves.toEqual({
      arrivedAt: "2026-12-10T12:02:00.000Z",
    });
    expect(onlyCall(marked)).toMatchObject({
      path: "/api/v1/assistant/bookings/booking-1/arrival",
      method: "PUT",
    });

    const undone = answering(204);
    await createAssistantApi(undone).undoArrival("booking-1");
    expect(onlyCall(undone)).toMatchObject({
      path: "/api/v1/assistant/bookings/booking-1/arrival",
      method: "DELETE",
    });
  });

  it("reports a sale as wrong with its reason (E-P08a)", async () => {
    const fetcher = answering(200, {
      reason: "Monto equivocado",
      reportedAt: "2026-12-10T14:15:00Z",
    });

    await expect(
      createAssistantApi(fetcher).reportSaleMistake("payment-1", "Monto equivocado"),
    ).resolves.toEqual({ reason: "Monto equivocado", reportedAt: "2026-12-10T14:15:00Z" });
    expect(onlyCall(fetcher)).toEqual({
      path: "/api/v1/assistant/payments/payment-1/mistake-report",
      method: "PUT",
      body: { reason: "Monto equivocado" },
    });
  });

  it("keeps the problem code of a refused late cancel", async () => {
    const fetcher = answering(409, { code: "booking_already_started", status: 409 });

    await expect(createAssistantApi(fetcher).cancelBookingLate("booking-1")).rejects.toEqual(
      expect.objectContaining({ code: "booking_already_started", status: 409 }),
    );
    await expect(createAssistantApi(fetcher).cancelBookingLate("booking-1")).rejects.toBeInstanceOf(
      AssistantApiError,
    );
  });
});
