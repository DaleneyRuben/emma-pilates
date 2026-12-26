import { ApiError } from "../../../api/problem";
import { checkDraft, draftOf } from "./pause-draft";
import {
  blockedLine,
  endCopy,
  firstDayProblem,
  pauseRefusal,
  canBookFromLine,
} from "./health-pause-copy";
import {
  healthPause,
  noHealthPauses,
} from "../../../test/health-pause-fixtures";

const today = "2026-11-27";

const refusal = (code: string, detail?: string) =>
  new ApiError({
    status: 409,
    code,
    ...(detail === undefined ? {} : { detail }),
  });

describe("the days of a health pause (347)", () => {
  const rules = {
    ...noHealthPauses,
    lastAttendedOn: "2026-11-24",
    earliestStartsOn: null,
  };
  const draft = (startsOn: string, endsOn: string) => ({
    startsOn,
    endsOn,
    note: "",
  });

  it("cannot start on or before the last class she attended", () => {
    expect(
      checkDraft(draft("2026-11-24", "2026-12-20"), rules, undefined, today)
        .startsOnProblem,
    ).toBe("Vino a clase el mar 24 nov. Elige otro primer día.");
    expect(
      checkDraft(draft("2026-11-25", "2026-12-20"), rules, undefined, today)
        .ready,
    ).toBe(true);
  });

  it("sends the Coordinator to the Administrator before her limit", () => {
    const limited = { ...rules, earliestStartsOn: "2026-11-26" };
    expect(firstDayProblem("2026-11-25", limited, undefined)).toBe(
      "Antes del jue 26 nov, solo Administración puede empezarla.",
    );
    // A pause already given keeps the first day it has.
    expect(firstDayProblem("2026-11-25", limited, "2026-11-25")).toBeNull();
  });

  it("can end yesterday at the earliest and never before it starts", () => {
    expect(
      checkDraft(draft("2026-11-25", "2026-11-26"), rules, undefined, today)
        .ready,
    ).toBe(true);
    expect(
      checkDraft(draft("2026-11-25", "2026-11-25"), rules, undefined, today)
        .endsOnProblem,
    ).toBe("El último día de la pausa puede ser ayer o después.");
    expect(
      checkDraft(draft("2026-12-10", "2026-12-01"), rules, undefined, today)
        .endsOnProblem,
    ).toBe("El último día no puede ser anterior al primero.");
  });

  it("waits quietly while a date is half written", () => {
    expect(checkDraft(draftOf(undefined), rules, undefined, today)).toEqual({
      startsOn: null,
      endsOn: null,
      startsOnProblem: null,
      endsOnProblem: null,
      ready: false,
    });
  });
});

describe("the words of a health pause (347)", () => {
  it("tells each Role who solves an observed payment", () => {
    expect(blockedLine("health_pause_payment_observed", "administrator")).toBe(
      "Hay un pago por regularizar. Resuélvelo primero.",
    );
    expect(blockedLine("health_pause_payment_observed", "coordinator")).toBe(
      "Hay un pago por regularizar. Lo resuelve Administración.",
    );
  });

  it("ends a pause that ran and removes one that did not", () => {
    const pause = healthPause(0);
    expect(
      endCopy({ ...pause, startsOn: "2026-11-26" }, "Sofía", today),
    ).toMatchObject({
      removes: false,
      title: "¿Terminar la pausa hoy?",
      line: "Sofía puede reservar desde hoy.",
    });
    expect(
      endCopy({ ...pause, startsOn: today }, "Sofía", today),
    ).toMatchObject({
      removes: true,
      line: "Empezó hoy. Su plan queda como antes.",
    });
    expect(
      endCopy({ ...pause, startsOn: "2026-11-28" }, "Sofía", today).line,
    ).toBe("Todavía no empezó. Su plan queda como antes.");
  });

  it("shows the API's sentence and knows when other dates would do", () => {
    expect(
      pauseRefusal(refusal("health_pause_overlaps", "Ya hay una."), false),
    ).toEqual({ aboutDates: true, text: "Ya hay una." });
    expect(
      pauseRefusal(refusal("health_pause_access_denied", "No puedes."), false),
    ).toEqual({ aboutDates: false, text: "No puedes." });
    expect(pauseRefusal(refusal("internal_error", "x"), false)).toBeNull();
    expect(pauseRefusal(new Error("offline"), false)).toBeNull();
  });

  // Booking ADR-0022: back before the studio opens, she still cannot book.
  it("says when she can book only once booking is open", () => {
    const rules = { bookingOpen: false, openingDate: "2026-12-22" } as never;
    expect(canBookFromLine("2026-12-20", rules)).toBeNull();
    expect(canBookFromLine("2026-12-21", rules)).toBe(
      "Puede reservar desde el mar 22 dic.",
    );
    // Owner, 2026-12-26: with no opening date yet, no day can be promised.
    expect(
      canBookFromLine("2026-12-20", { bookingOpen: false } as never),
    ).toBeNull();
    expect(canBookFromLine("2026-12-20")).toBe(
      "Puede reservar desde el lun 21 dic.",
    );
  });
});
