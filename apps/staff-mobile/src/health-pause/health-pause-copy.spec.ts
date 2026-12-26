import type { HealthPausePreviewDto } from "@pilates/api-contracts";

import {
  canEndPause,
  effectRows,
  endSheetCopy,
  pauseFacts,
  pauseHeroLines,
  pauseRefusal,
} from "./health-pause-copy";
import { activePause, boardToday, grantPreview } from "./health-pause-fixtures";

const rows = (preview: Partial<HealthPausePreviewDto>, today = boardToday) =>
  effectRows({ ...grantPreview, ...preview }, "Andrea", today).map(({ details, title }) => [
    title,
    ...details,
  ]);

const bare: Partial<HealthPausePreviewDto> = { returnedClasses: [], cancelledBookings: [] };
const notice = ["Le avisamos a Andrea", "Sin decir el motivo"];

describe("what a health pause does, row by row", () => {
  it("reads as E-C19", () => {
    expect(rows({})).toEqual([
      ["El plan vence el jue 14 ene", "Antes, el vie 11 dic"],
      [
        "Vuelven 2 clases a su plan",
        "mié 18 nov · 18:00 · Faltó",
        "lun 23 nov · 18:00 · Sin asistencia marcada",
      ],
      ["Se cancela 1 reserva", "lun 30 nov · 18:00 · vuelve a su plan"],
      notice,
    ]);
  });

  it("moves the next plan and takes the 15-day pause away (E-C19a)", () => {
    expect(
      rows({
        ...bare,
        plan: { ...grantPreview.plan, endsOn: "2026-12-14", endsOnAfter: "2027-01-07" },
        nextPlans: [
          {
            planName: "Paquete de 8 clases",
            pending: false,
            startsOn: "2026-12-15",
            startsOnAfter: "2027-01-08",
          },
        ],
        freezes: [
          {
            startsOn: "2026-11-30",
            endsOn: "2026-12-05",
            effect: "removed",
            endsOnAfter: null,
          },
        ],
      }),
    ).toEqual([
      ["El plan vence el jue 7 ene", "Antes, el lun 14 dic"],
      ["Su próximo plan empieza el vie 8 ene", "Antes, el mar 15 dic"],
      ["Se quita su pausa de 15 días", "lun 30 nov al sáb 5 dic", "Puede volver a pedirla"],
      notice,
    ]);
  });

  // R14: ending a pause a renewal split shortens both plans, told apart by name.
  it("says when each plan ends when the pause is split between two", () => {
    expect(
      rows({
        ...bare,
        action: "end",
        plan: { ...grantPreview.plan, endsOn: "2026-12-20", endsOnAfter: "2026-12-11" },
        otherPlans: [
          {
            subscriptionId: "plan-2",
            planName: "Paquete de 8 clases",
            endsOn: "2027-01-20",
            endsOnAfter: "2027-01-11",
          },
        ],
        cancelledBookings: [
          { ...grantPreview.cancelledBookings[0]!, startsAt: "2027-01-05T22:00:00.000Z" },
        ],
      }),
    ).toEqual([
      [
        "El plan vence el vie 11 dic",
        grantPreview.plan.planName,
        "Con la pausa completa, el dom 20 dic",
      ],
      [
        "El plan vence el lun 11 ene",
        "Paquete de 8 clases",
        "Con la pausa completa, el mié 20 ene",
      ],
      // The second plan still reaches that day.
      ["Se cancela 1 reserva", "mar 5 ene · 18:00 · vuelve a su plan"],
      notice,
    ]);
  });

  // Owner, 2026-12-22 (rule 38): taking the health pause away gives the other one back.
  it("says her 15-day pause comes back", () => {
    expect(
      rows({
        ...bare,
        freezes: [
          {
            startsOn: "2026-11-30",
            endsOn: "2026-12-05",
            effect: "restored",
            endsOnAfter: null,
          },
        ],
      })[1],
    ).toEqual(["Vuelve su pausa de 15 días", "lun 30 nov al sáb 5 dic"]);
  });

  it("ends a 15-day pause that is running with the days it used (E-C19b)", () => {
    expect(
      rows({
        ...bare,
        freezes: [
          {
            startsOn: "2026-11-23",
            endsOn: "2026-11-29",
            effect: "shortened",
            endsOnAfter: "2026-11-26",
          },
        ],
      })[1],
    ).toEqual(["Su pausa de 15 días termina el jue 26 nov", "Cuenta como usada: 4 días"]);
  });

  it("withdraws the pause she asked for (E-C19c)", () => {
    expect(
      rows({
        ...bare,
        freezes: [
          {
            startsOn: "2026-12-10",
            endsOn: "2026-12-12",
            effect: "request_withdrawn",
            endsOnAfter: null,
          },
        ],
      })[1],
    ).toEqual(["Se retira la pausa que pidió", "jue 10 al sáb 12 dic", "Puede volver a pedirla"]);
  });

  it("brings an expired plan back and moves the unused new one (E-C19d)", () => {
    expect(
      rows({
        ...bare,
        plan: { ...grantPreview.plan, endsOn: "2026-11-14", endsOnAfter: "2026-12-12" },
        nextPlans: [
          {
            planName: "Paquete de 8 clases",
            pending: false,
            startsOn: "2026-11-15",
            startsOnAfter: "2026-12-13",
          },
        ],
        returnedClasses: [
          {
            ...grantPreview.returnedClasses[0]!,
            startsAt: "2026-11-11T22:00:00.000Z",
            reason: "late_cancellation",
          },
        ],
      }),
    ).toEqual([
      ["El plan vence el sáb 12 dic", "Había vencido el sáb 14 nov"],
      ["Su plan nuevo empieza el dom 13 dic", "Antes, el dom 15 nov"],
      ["Vuelve 1 clase a su plan", "mié 11 nov · 18:00 · Canceló tarde"],
      notice,
    ]);
  });

  it("names the founder's benefit and the waitlists, in the board's order", () => {
    expect(
      rows({
        recoversFounderPlace: true,
        waitlists: [
          { startsAt: "2026-11-30T23:00:00.000Z", classTypeName: "Mat", branchName: "Centro" },
        ],
      }).map(([title]) => title),
    ).toEqual([
      "El plan vence el jue 14 ene",
      "Recupera su membresía fundadora",
      "Vuelven 2 clases a su plan",
      "Se cancela 1 reserva",
      "Sale de 1 lista de espera",
      "Le avisamos a Andrea",
    ]);
  });

  it("says a booking is past the plan when she returns earlier (E-C22b)", () => {
    expect(
      rows({
        action: "change",
        returnedClasses: [],
        plan: { ...grantPreview.plan, endsOn: "2027-01-14", endsOnAfter: "2026-12-31" },
        cancelledBookings: [
          { ...grantPreview.cancelledBookings[0]!, startsAt: "2027-01-08T22:00:00.000Z" },
        ],
      })[1],
    ).toEqual([
      "Se cancela 1 reserva",
      "vie 8 ene · 18:00 · vuelve a su plan",
      "Su plan ya no llega a ese día",
    ]);
  });

  it("counts a class as used again (E-C22c)", () => {
    expect(
      rows({ ...bare, action: "change", countedAgain: [grantPreview.returnedClasses[0]!] })[1],
    ).toEqual(["1 clase vuelve a contar como usada", "mié 18 nov · 18:00 · Faltó"]);
  });

  it("leaves out what does not change and who is not told", () => {
    expect(
      rows({
        ...bare,
        action: "change",
        notifiesClient: false,
        plan: { ...grantPreview.plan, endsOn: "2027-01-14" },
      }),
    ).toEqual([["El plan vence el jue 14 ene"]]);
  });

  it("compares with the whole pause when it ends today (E-C23, E-C23d)", () => {
    expect(
      rows({
        ...bare,
        action: "end",
        plan: { ...grantPreview.plan, endsOn: "2027-01-14", endsOnAfter: "2026-12-21" },
        nextPlans: [
          {
            planName: "Paquete de 8 clases",
            pending: false,
            startsOn: "2027-01-15",
            startsOnAfter: "2026-12-22",
          },
        ],
      }),
    ).toEqual([
      ["El plan vence el lun 21 dic", "Con la pausa completa, el jue 14 ene"],
      ["Su próximo plan empieza el mar 22 dic", "Con la pausa completa, el vie 15 ene"],
      notice,
    ]);
  });

  it("says which cancelled bookings do not come back (E-C23)", () => {
    const ended = (cancelledBookingsNotRestored: number) =>
      rows({ ...bare, action: "end", cancelledBookingsNotRestored })[1];
    expect(ended(1)).toEqual(["La reserva cancelada no se repone", "La clase sigue en su plan"]);
    expect(ended(2)).toEqual([
      "Las reservas canceladas no se reponen",
      "Las clases siguen en su plan",
    ]);
    expect(ended(0)).toEqual(notice);
  });

  it("compares with the pause when it is removed (E-C23a)", () => {
    expect(
      rows({
        ...bare,
        action: "remove",
        plan: { ...grantPreview.plan, endsOn: "2026-12-25", endsOnAfter: "2026-12-11" },
      })[0],
    ).toEqual(["El plan vence el vie 11 dic", "Con la pausa, el vie 25 dic"]);
  });
});

describe("the pause's own words", () => {
  it("heads the review and the detail with its days", () => {
    expect(pauseHeroLines("2026-11-17", "2026-12-20")).toEqual([
      "Del mar 17 nov al dom 20 dic · 34 días",
      "Puede reservar desde el lun 21 dic",
    ]);
    // Booking ADR-0022: back before the studio opens, she still cannot book.
    expect(pauseHeroLines("2026-11-17", "2026-12-20", { until: "2026-12-22" })).toHaveLength(1);
    expect(pauseHeroLines("2026-11-17", "2026-12-20", { until: "2026-12-21" })).toHaveLength(2);
    expect(pauseHeroLines("2026-12-07", "2026-12-20")[0]).toBe("Del lun 7 al dom 20 dic · 14 días");
  });

  it("says who granted it, who changed it last and when it ended (E-C21, E-C21b)", () => {
    expect(pauseFacts(activePause)).toEqual([
      ["Vence", "jue 14 ene (antes vie 11 dic)"],
      ["La dio", "Ana Méndez · vie 27 nov"],
    ]);
    expect(
      pauseFacts({
        ...activePause,
        state: "ended",
        changes: [
          ...activePause.changes,
          {
            ...activePause.changes[0]!,
            kind: "changed",
            changedAt: "2026-11-30T15:00:00.000Z",
            changedByName: "Patricia Quispe",
          },
        ],
      }).slice(2),
    ).toEqual([
      ["La cambió", "Patricia Quispe · lun 30 nov"],
      ["Terminó", "dom 20 dic"],
    ]);
  });

  it("asks to end it today, or to remove it until its first day (rule 16)", () => {
    expect(endSheetCopy(activePause, "Andrea", boardToday)).toEqual({
      action: "Terminar pausa",
      line: "Andrea puede reservar desde hoy.",
      title: "¿Terminar la pausa hoy?",
    });
    expect(endSheetCopy({ ...activePause, startsOn: "2026-12-07" }, "Andrea", boardToday)).toEqual({
      action: "Quitar pausa",
      line: "Todavía no empezó. Su plan queda como antes.",
      title: "¿Quitar la pausa?",
    });
    expect(endSheetCopy({ ...activePause, startsOn: boardToday }, "Andrea", boardToday).line).toBe(
      "Empezó hoy. Su plan queda como antes.",
    );
  });

  it("only lets a pause that has not ended be changed", () => {
    expect(canEndPause(activePause)).toBe(true);
    expect(canEndPause({ ...activePause, state: "scheduled" })).toBe(true);
    expect(canEndPause({ ...activePause, state: "ended" })).toBe(false);
    expect(canEndPause({ ...activePause, state: "removed" })).toBe(false);
  });
});

describe("a refused pause", () => {
  it("says the server's sentence and asks for other dates", () => {
    expect(
      pauseRefusal(
        {
          code: "health_pause_attended",
          detail: "Vino a clase el lun 23 nov. Elige otro primer día.",
        },
        false,
      ),
    ).toEqual({ dates: true, text: "Vino a clase el lun 23 nov. Elige otro primer día." });
  });

  it("lets a pause with an observed payment be shortened (E-C22g)", () => {
    expect(
      pauseRefusal(
        {
          code: "health_pause_payment_observed",
          detail: "Hay un pago por regularizar. Lo resuelve la administradora.",
        },
        true,
      )?.text,
    ).toBe("Hay un pago por regularizar. Puedes acortar la pausa, no alargarla.");
  });

  it("knows nothing of any other failure", () => {
    expect(pauseRefusal({ code: "internal_error", detail: "boom" }, false)).toBeNull();
    expect(pauseRefusal(null, false)).toBeNull();
  });
});
