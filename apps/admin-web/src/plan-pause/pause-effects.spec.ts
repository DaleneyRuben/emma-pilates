import type { HealthPauseClassDto } from "@pilates/api-contracts";
import { grantPreview } from "../test/health-pause-fixtures";
import { healthPauseEffects } from "./pause-effects";

const today = "2026-11-27";
const lines = (extra: Partial<Parameters<typeof healthPauseEffects>[0]>) =>
  healthPauseEffects({ ...grantPreview, ...extra }, "Sofía", today).map(
    ({ title, details }) => [title, ...details],
  );

const classAt = (
  startsAt: string,
  reason: HealthPauseClassDto["reason"],
): HealthPauseClassDto => ({
  bookingId: startsAt,
  startsAt,
  classTypeName: "Reformer",
  branchName: "Centro",
  reason,
});

describe("what a health pause does (347)", () => {
  it("says only the new end and the notice when nothing else moves", () => {
    expect(lines({})).toEqual([
      ["El plan vence el mié 30 dic", "Antes, el vie 4 dic"],
      ["Le avisamos a Sofía", "Sin decir el motivo"],
    ]);
  });

  it("lists classes, bookings and waitlists with their times in La Paz", () => {
    expect(
      lines({
        returnedClasses: [
          classAt("2026-11-26T22:00:00.000Z", "unmarked"),
          classAt("2026-11-25T22:00:00.000Z", "no_show"),
        ],
        cancelledBookings: [classAt("2026-11-28T13:00:00.000Z", "cancelled")],
        recoversFounderPlace: true,
        notifiesClient: false,
      }),
    ).toEqual([
      ["El plan vence el mié 30 dic", "Antes, el vie 4 dic"],
      ["Recupera su membresía fundadora"],
      [
        "Vuelven 2 clases a su plan",
        "jue 26 nov · 18:00 · Sin asistencia marcada",
        "mié 25 nov · 18:00 · Faltó",
      ],
      ["Se cancela 1 reserva", "sáb 28 nov · 09:00 · vuelve a su plan"],
    ]);
  });

  it("says a plan had already expired, and calls a started one her new plan", () => {
    const plan = { ...grantPreview.plan, endsOn: "2026-11-20" };
    const next = {
      subscriptionId: "next",
      planName: "Paquete de 8 clases",
      startsOn: "2026-11-21",
      endsOn: "2026-12-20",
      startsOnAfter: "2026-12-31",
      endsOnAfter: "2027-01-29",
      pending: false,
    };
    expect(lines({ plan, nextPlans: [next], notifiesClient: false })).toEqual([
      ["El plan vence el mié 30 dic", "Había vencido el vie 20 nov"],
      ["Su plan nuevo empieza el jue 31 dic", "Antes, el sáb 21 nov"],
    ]);
  });

  it("names both plans when it ends a pause split between them (R14)", () => {
    const plan = {
      ...grantPreview.plan,
      planName: "8 clases",
      endsOn: "2026-12-10",
      endsOnAfter: "2026-12-04",
    };
    expect(
      lines({
        action: "end",
        plan,
        otherPlans: [
          { ...plan, planName: "12 clases", endsOnAfter: "2026-12-09" },
        ],
        notifiesClient: false,
      }),
    ).toEqual([
      [
        "El plan vence el vie 4 dic",
        "8 clases",
        "Con la pausa completa, el jue 10 dic",
      ],
      [
        "El plan vence el mié 9 dic",
        "12 clases",
        "Con la pausa completa, el jue 10 dic",
      ],
    ]);
  });

  it("compares ending it with the whole pause and says what is not restored", () => {
    expect(
      lines({
        action: "end",
        plan: {
          ...grantPreview.plan,
          endsOn: "2026-12-30",
          endsOnAfter: "2026-12-06",
        },
        cancelledBookings: [classAt("2026-12-10T22:00:00.000Z", "cancelled")],
        cancelledBookingsNotRestored: 2,
        notifiesClient: false,
      }),
    ).toEqual([
      ["El plan vence el dom 6 dic", "Con la pausa completa, el mié 30 dic"],
      [
        "Se cancela 1 reserva",
        "jue 10 dic · 18:00 · vuelve a su plan",
        "Su plan ya no llega a ese día",
      ],
      ["Las reservas canceladas no se reponen", "Las clases siguen en su plan"],
    ]);
  });
});
