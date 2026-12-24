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

// R22: how many friends still get a free class this month, as the API counts them.
describe("monthLine", () => {
  it.each([
    [month(1, 0), "Tu próxima amiga recibe 1 clase gratis."],
    [month(3, 0), "Tus próximas 3 amigas reciben 1 clase gratis cada una."],
    // What is left, never the limit.
    [month(2, 1), "Tus próximas 2 amigas reciben 1 clase gratis cada una."],
    [month(0, 1), "Ya regalaste tu clase gratis. El próximo mes tienes otra."],
    [month(0, 3), "Ya regalaste tus 3 clases gratis. El próximo mes tienes más."],
    // The studio lowered the number mid-month: she gave more than it says today.
    [month(0, 3, 1), "Ya regalaste tus 3 clases gratis. El próximo mes tienes más."],
  ])("reads the month (%#)", (referrals, line) => {
    expect(monthLine(referrals, undefined)?.join(" ")).toBe(line);
  });

  it("says nothing when the API sends no month, or the studio gives none", () => {
    const { codeActive, referralCode, referrals } = month(1, 0);
    expect(monthLine({ codeActive, referralCode, referrals }, 1)).toBeNull();
    expect(monthLine(month(0, 0), undefined)).toBeNull();
  });

  it("without a plan, promises the class only while the studio gives one", () => {
    const inactive = { ...month(0, 0), codeActive: false };
    expect(monthLine(inactive, 3)?.join(" ")).toBe(
      "Con un plan, tu próxima amiga recibe 1 clase gratis.",
    );
    expect(monthLine(inactive, 0)).toBeNull();
    expect(monthLine(inactive, undefined)).toBeNull();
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
