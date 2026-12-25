import type { ClientSubscriptionDto, StudioRulesDto } from "@pilates/api-contracts";

import { endsSoon, miPlanCase } from "./mi-plan-case";

const today = "2026-11-27";
const rules = { bookingWindowDays: 7, openingDate: null, plansFromPriceCentavos: 56_000 };
const plan = {
  id: "plan-1",
  planName: "Trimestral 36 clases",
  originalClassAllowance: 36,
  remainingClassAllowance: 35,
  startsOn: "2026-11-27",
  endsOn: "2027-02-24",
};
const next = { ...plan, id: "plan-2", startsOn: "2026-11-30", endsOn: "2027-02-27" };
const pass = (usedClassStartsAt: string | null) => ({
  ...plan,
  planName: "Pase de invitada",
  originalClassAllowance: 1,
  remainingClassAllowance: usedClassStartsAt === null ? 1 : 0,
  startsOn: "2026-11-26",
  endsOn: "2026-12-25",
  guestPass: { usedClassStartsAt },
});
const running = { id: "f", state: "approved", startsOn: "2026-11-25", endsOn: "2026-12-20" };

function show(
  view: object = {},
  more: Partial<Parameters<typeof miPlanCase>[0]> = {},
  sub: object = {},
) {
  return miPlanCase({
    booked: false,
    recommendation: null,
    rules: rules as unknown as StudioRulesDto,
    today,
    view: {
      status: "active",
      subscription: { ...plan, ...sub },
      ...view,
    } as unknown as ClientSubscriptionDto,
    ...more,
  });
}
const ends = (endsOn: string, remainingClassAllowance = 6) => ({ endsOn, remainingClassAllowance });

describe("miPlanCase", () => {
  it("books with classes and time left, and lists renewing and pausing", () => {
    const shown = show(
      { canRequestFreeze: true, founderRenewalDeadline: "2027-03-04" },
      {
        recommendation: "3 clases por semana",
      },
    );
    expect(shown).toMatchObject({
      action: { kind: "book" },
      lines: ["Vence el mié 24 feb"],
      ring: { left: 35, of: 36, words: "clases restantes" },
      state: "Activo",
      title: "Trimestral 36 clases",
    });
    expect(shown.renewNote).toBe("Renueva antes del jue 4 mar y mantienes tu 15 % de descuento.");
    expect(shown.rows).toEqual(["renew", "pause"]);
    expect(shown.details).toEqual([
      ["Recomendado", "3 clases por semana"],
      ["Empezó", "vie 27 nov"],
    ]);
  });

  it.each([
    ["2026-11-27", "Termina hoy"],
    ["2026-11-28", "Termina mañana"],
    ["2026-11-30", "Termina en 3 días"],
    ["2026-12-02", "Termina en 5 días"],
  ])("renews when it ends on %s", (endsOn, line) => {
    const shown = show({ canRequestFreeze: true }, {}, ends(endsOn));
    expect(shown).toMatchObject({ action: { kind: "renew" }, lines: [line], state: "Por vencer" });
    expect(shown.rows).toEqual(["book", "pause"]);
  });

  it("still books six days before the end", () => {
    const shown = show({}, {}, ends("2026-12-03"));
    expect(shown).toMatchObject({ action: { kind: "book" }, lines: ["Vence el jue 3 dic"] });
  });

  it("renews without classes, and offers no booking", () => {
    const shown = show({}, {}, ends("2026-12-20", 0));
    expect(shown).toMatchObject({ action: { kind: "renew" }, state: "Activo" });
    expect(shown.lines).toEqual(["Vence el dom 20 dic"]);
    expect(shown.rows).toEqual([]);
  });

  it("keeps the day it ends in Detalles when nothing else says it", () => {
    expect(show({}, {}, ends("2026-11-30", 0)).details).toContainEqual(["Vence", "lun 30 nov"]);
    expect(show({}, {}, ends("2026-11-30")).details).not.toContainEqual(["Vence", "lun 30 nov"]);
  });

  it("says one class left in the singular, and gifts on their own line", () => {
    const single = { originalClassAllowance: 1, remainingClassAllowance: 1 };
    expect(show({}, {}, single).ring).toMatchObject({ of: 1, words: "clase restante" });
    const gifts = show(
      {},
      {},
      {
        extraClasses: 2,
        extraClassesLine: "Clases extra: 2 · Campaña",
        remainingClassAllowance: 33,
      },
    );
    expect(gifts.ring).toMatchObject({ left: 35, of: 38 });
    expect(gifts.lines).toEqual(["33 del plan + 2 de regalo (campaña)", "Vence el mié 24 feb"]);
  });

  it("has no solid button while paused, and renews there when it is time", () => {
    const paused = show({ freeze: running });
    expect(paused).toMatchObject({ action: { kind: "none" }, state: "En pausa" });
    expect(paused.rows).toEqual(["freeze", "renew"]);
    expect(show({ freeze: running }, {}, ends("2027-02-24", 0))).toMatchObject({
      action: { kind: "renew" },
      state: "En pausa",
    });
  });

  it("keeps booking with a pause asked, approved ahead or refused", () => {
    for (const state of ["requested", "approved", "refused"]) {
      const freeze = { ...running, state, startsOn: "2026-12-07", endsOn: "2026-12-13" };
      expect(show({ freeze })).toMatchObject({ action: { kind: "book" }, state: "Activo" });
    }
    const freeze = { ...running, state: "refused", startsOn: "2026-12-07", endsOn: "2026-12-13" };
    expect(show({ canRequestFreeze: true, freeze }).rows).toEqual(["freeze", "renew", "pause"]);
  });

  describe("with the next Plan paid", () => {
    it("never renews: it books, also in its last days", () => {
      const shown = show({ nextSubscription: next }, {}, ends("2026-11-28"));
      expect(shown).toMatchObject({ action: { kind: "book" }, lines: ["Termina mañana"] });
      expect(shown.rows).toEqual(["next"]);
      expect(shown.details).toContainEqual(["Vence", "sáb 28 nov"]);
    });

    it("without classes, books once that Plan opened its classes, and says when until then", () => {
      const left = ends("2026-12-20", 0);
      expect(show({ nextSubscription: next }, {}, left).action).toEqual({ kind: "book" });
      const far = { ...next, startsOn: "2026-12-21" };
      expect(show({ nextSubscription: far }, {}, left).action).toEqual({
        kind: "opens",
        line: "Podrás reservar desde el mar 15 dic.",
      });
    });
  });

  it("shows a Plan that starts later, and when she can book", () => {
    const soon = show({ startsLater: true }, {}, next);
    expect(soon).toMatchObject({
      action: { kind: "book" },
      lines: ["Empieza el lun 30 nov"],
      state: "Por empezar",
    });
    expect(soon.rows).toEqual([]);
    expect(soon.details).toEqual([
      ["Empieza", "lun 30 nov"],
      ["Vence", "sáb 27 feb"],
    ]);
    expect(show({ startsLater: true }, {}, { ...next, startsOn: "2026-12-14" }).action).toEqual({
      kind: "opens",
      line: "Podrás reservar desde el mar 8 dic.",
    });
  });

  it("offers no booking before the studio opens it", () => {
    const closed = {
      ...rules,
      bookingOpen: false,
      openingDate: "2027-01-04",
    } as unknown as StudioRulesDto;
    expect(show({}, { rules: closed }).action.kind).toBe("opens");
    expect(show({}, { rules: closed }, ends("2026-11-30")).rows).toEqual([]);
  });

  it("regularizes an observed payment, and waits while it is in review", () => {
    const pause = { reason: "El banco no muestra la transferencia.", regularization: "none" };
    const held = show({ canRequestFreeze: true, pause });
    expect(held).toMatchObject({ action: { kind: "regularize" }, state: null });
    expect(held.rows).toEqual([]);
    expect(show({ pause: { ...pause, regularization: "in_review" } }).action.kind).toBe("review");
  });

  describe("for a guest", () => {
    const used = "2026-11-25T14:00:00.000Z";
    const ahead = "2026-11-30T14:00:00.000Z";

    it("books her free class, with buying in the list", () => {
      const shown = show({ subscription: pass(null) });
      expect(shown).toMatchObject({
        action: { kind: "bookFree" },
        lines: ["Úsala antes del vie 25 dic"],
        ring: { left: 1, of: 1, words: "clase gratis" },
        state: null,
        title: "Tu clase gratis de invitada",
      });
      expect(shown.rows).toEqual(["buy"]);
      expect(shown.details).toEqual([["Empezó", "jue 26 nov"]]);
    });

    it("shows the day of the class she booked, or used", () => {
      const booked = show({ subscription: pass(ahead) }, { booked: true });
      expect(booked).toMatchObject({
        action: { kind: "buy" },
        lines: [],
        ring: { day: { hour: "10:00", number: "30", weekday: "lun" }, left: 1, of: 1 },
        title: "Tu clase gratis está reservada",
      });
      expect(booked.details).toEqual([
        ["Empezó", "jue 26 nov"],
        ["Vence", "vie 25 dic"],
      ]);
      expect(show({ subscription: pass(used) })).toMatchObject({
        ring: { day: { number: "25", weekday: "mié" }, left: 0, of: 1 },
        title: "Clase de invitada usada",
      });
    });

    it("shows the Plan she bought once she used it", () => {
      const shown = show({
        nextSubscription: { ...next, remainingClassAllowance: 36 },
        subscription: pass(used),
      });
      expect(shown).toMatchObject({
        action: { kind: "book" },
        lines: ["Empieza el lun 30 nov", "Tu clase de invitada ya se usó."],
        ring: { left: 36, of: 36 },
        state: "Por empezar",
        title: "Trimestral 36 clases",
      });
      expect(shown.rows).toEqual([]);
      expect(shown.details[0]).toEqual(["Empieza", "lun 30 nov"]);
    });

    it("offers nothing to buy with the class booked and a Plan bought", () => {
      const view = { nextSubscription: next, subscription: pass(ahead) };
      const shown = show(view, { booked: true });
      expect(shown.action.kind).toBe("book");
      expect(shown.rows).toEqual(["next"]);
    });
  });
});

describe("endsSoon", () => {
  it("counts five days or fewer", () => {
    expect(endsSoon("2026-12-02", today)).toBe(true);
    expect(endsSoon("2026-12-03", today)).toBe(false);
  });
});
