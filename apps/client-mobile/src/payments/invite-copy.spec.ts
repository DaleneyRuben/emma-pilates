import type { ReferralsDto } from "@pilates/api-contracts";

import { monthLine, wonAClass } from "./invite-copy";

const month = (left: number, given: number, limit = left + given) =>
  ({
    codeActive: true,
    monthlyFreeClassesGiven: given,
    monthlyInviteLimit: limit,
    monthlyInvitesLeft: left,
    referralCode: "LUCIA",
    referrals: [],
  }) satisfies ReferralsDto;

// R22: the free classes of the month she has given, as the API counts them.
describe("monthLine", () => {
  it.each([
    [month(0, 1), "Ya regalaste tu clase gratis. El próximo mes tienes otra."],
    [month(0, 3), "Ya regalaste tus 3 clases gratis. El próximo mes tienes más."],
    // The studio lowered the number mid-month: she gave more than it says today.
    [month(0, 3, 1), "Ya regalaste tus 3 clases gratis. El próximo mes tienes más."],
  ])("reads the month (%#)", (referrals, line) => {
    expect(monthLine(referrals)?.join(" ")).toBe(line);
  });

  it("says nothing while a friend still gets a free class", () => {
    for (const some of [month(1, 0), month(3, 0), month(2, 1)]) expect(monthLine(some)).toBeNull();
  });

  it("says nothing when the API sends no month, or the studio gives none", () => {
    const { codeActive, referralCode, referrals } = month(1, 0);
    expect(monthLine({ codeActive, referralCode, referrals })).toBeNull();
    expect(monthLine(month(0, 0))).toBeNull();
  });

  it("says nothing without a plan", () => {
    expect(monthLine({ ...month(0, 1), codeActive: false })).toBeNull();
  });
});

describe("wonAClass", () => {
  const friend = {
    createdAt: "2026-12-01T15:00:00.000Z",
    freeClass: true,
    invitationStatus: "bought",
    referredClientId: "client-2",
    referredName: "Sofía G.",
    state: "pending",
  } as const;

  it("takes the class she won from the API, never from the purchase", () => {
    expect(wonAClass({ ...friend, inviteReward: "granted" })).toBe(true);
    expect(wonAClass({ ...friend, inviteReward: "owed" })).toBe(true);
    expect(wonAClass({ ...friend, inviteReward: "none" })).toBe(false);
  });

  it("reads an older API as before", () => {
    expect(wonAClass(friend)).toBe(true);
    expect(wonAClass({ ...friend, freeClass: false })).toBe(false);
    expect(wonAClass({ ...friend, invitationStatus: "registered" })).toBe(false);
  });
});
