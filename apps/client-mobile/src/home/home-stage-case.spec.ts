import type {
  ClientSubscriptionDto,
  ClientSubscriptionSummaryDto,
  PaymentDto,
  PurchaseIntentDto,
} from "@pilates/api-contracts";

import { homeStageCase, stageContent } from "./home-stage-case";

type Input = Parameters<typeof homeStageCase>[0];

const payment = { planName: "8 clases" } as PaymentDto;
const purchase = { id: "purchase-1" } as PurchaseIntentDto;
const plan = { planName: "8 clases", startsOn: "2027-03-01" } as ClientSubscriptionSummaryDto;
const ahead = { open: true, opensOn: "2027-02-22", plan };
const guestView = (usedClassStartsAt: string | null) =>
  ({
    nextSubscription: null,
    status: "active",
    subscription: { endsOn: "2026-12-25", guestPass: { usedClassStartsAt } },
  }) as unknown as ClientSubscriptionDto;

const kind = (input: Partial<Input>) =>
  homeStageCase({
    ahead: null,
    hasActivePlan: false,
    now: new Date("2026-11-27T12:00:00.000Z"),
    planOnTheWay: false,
    purchase: null,
    quiet: true,
    standing: { kind: "none" },
    view: { status: "none", subscription: null } as unknown as ClientSubscriptionDto,
    ...input,
  })?.kind;

describe("homeStageCase", () => {
  it("draws every Inicio without a Plan", () => {
    expect(kind({})).toBe("buy");
    expect(kind({ planOnTheWay: true })).toBe("soon");
    expect(kind({ purchase })).toBe("unsent");
    expect(kind({ standing: { kind: "in_review", payment } as Input["standing"] })).toBe("review");
    expect(kind({ standing: { kind: "rejected", payment } as Input["standing"] })).toBe("rejected");
  });

  it("keeps the cards for an active Plan and for one that ended", () => {
    const view = { status: "active", subscription: { endsOn: "2027-01-01" } };
    expect(kind({ hasActivePlan: true, view: view as ClientSubscriptionDto })).toBeUndefined();
    expect(kind({ view: { status: "expired" } as ClientSubscriptionDto })).toBeUndefined();
  });

  it("draws a Plan that starts later unless something else needs her", () => {
    expect(kind({ ahead, hasActivePlan: true })).toBe("ahead");
    expect(kind({ ahead, hasActivePlan: true, purchase })).toBeUndefined();
    expect(kind({ ahead, hasActivePlan: true, quiet: false })).toBeUndefined();
  });

  it("draws the guest's arch until her free class is booked, and once it is over", () => {
    const guest = (used: string | null, extra: Partial<Input> = {}) =>
      kind({ hasActivePlan: true, view: guestView(used), ...extra });
    expect(guest(null)).toBe("guest");
    expect(guest("2026-11-25T14:00:00.000Z")).toBe("guest");
    // Its booking leads Inicio; the drawing must not flash before it.
    expect(guest("2026-11-28T14:00:00.000Z")).toBeUndefined();
    expect(guest(null, { purchase })).toBeUndefined();
  });
});

describe("stageContent", () => {
  const none = { invite: false, offline: false, promotion: false };

  it("leaves more room to the cases with more words", () => {
    expect(stageContent({ kind: "buy" }, none).words).toBe(0);
    expect(stageContent({ kind: "buy" }, { ...none, promotion: true }).words).toBe(1);
    expect(stageContent({ kind: "buy" }, { ...none, invite: true })).toMatchObject({
      notice: true,
      words: 2,
    });
    expect(stageContent({ kind: "soon" }, none).words).toBe(1);
    expect(stageContent({ kind: "ahead", ...ahead }, none).words).toBe(1);
    expect(stageContent({ kind: "ahead", ...ahead, open: false }, none).words).toBe(0);
    expect(stageContent({ kind: "rejected", payment }, none).words).toBe(2);
    expect(stageContent({ kind: "unsent", purchase }, none).words).toBe(2);
  });
});
