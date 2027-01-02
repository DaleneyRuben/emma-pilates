import type { NotificationDto } from "@pilates/api-contracts";
import { formatNotificationTime } from "@pilates/mobile-core";

import { notificationIcon } from "./notification-groups";
import { feedbackLine, reviewLine, splitStaffNotices } from "./review-notices";

const now = new Date("2026-11-26T17:00:00.000Z");

const base = {
  category: "subscription_payment",
  title: "Comprobante por revisar",
  message: "Tienes un comprobante de pago pendiente de revisión.",
  createdAt: "2026-11-26T16:40:00.000Z",
  readAt: null,
} as const;

const payment = (
  id: string,
  outcome: "pending" | "approved" | "rejected",
  decided: { by: string; at: string } | null = null,
): NotificationDto =>
  ({
    ...base,
    id,
    type: "payment_submitted",
    destinationType: "payment",
    destinationId: `payment-${id}`,
    review: {
      subject: "payment",
      clientName: "Ana Pérez",
      planName: "Trimestral 36 clases",
      amountCentavos: 186_200,
      startsOn: null,
      endsOn: null,
      outcome,
      decidedByName: decided?.by ?? null,
      decidedAt: decided?.at ?? null,
    },
  }) as NotificationDto;

const sent = formatNotificationTime(base.createdAt, now);

const freeze = (outcome: "pending" | "approved"): NotificationDto =>
  ({
    ...base,
    id: `freeze-${outcome}`,
    type: "freeze_requested",
    title: "Pausa por revisar",
    destinationType: "freeze",
    destinationId: "freeze-1",
    review: {
      subject: "freeze",
      clientName: "Lucía Fernández",
      planName: "Trimestral 36 clases",
      amountCentavos: null,
      startsOn: "2026-11-23",
      endsOn: "2026-11-29",
      outcome,
      decidedByName: outcome === "pending" ? null : "Ana Torres",
      decidedAt: outcome === "pending" ? null : "2026-11-24T16:00:00.000Z",
    },
  }) as NotificationDto;

// Walkthrough n.º 12 (E-F07) and n.º 11 (E-F20).
describe("the Administrator's review and feedback notices", () => {
  it("puts pending reviews on top, decided ones below, and keeps the rest", () => {
    const other = { ...base, id: "x", type: "session_cancelled" } as NotificationDto;
    const split = splitStaffNotices(
      [
        payment("a", "approved", { by: "Gabriela Rojas", at: "2026-11-26T16:50:00.000Z" }),
        payment("b", "pending"),
        other,
        { ...base, id: "old", type: "payment_submitted" } as NotificationDto,
      ],
      now,
    );

    expect(split.pending.map((item) => item.id)).toEqual(["b"]);
    expect(split.decided.map((item) => item.id)).toEqual(["a"]);
    // A server without the review fields keeps the old grouped rows.
    expect(split.rest.map((item) => item.id)).toEqual(["x", "old"]);
  });

  // Follow-up 347 (E-F33): what the Coordinator did waits until it is read.
  it("puts an unread health pause first and a read one below", () => {
    const pause = (id: string, readAt: string | null) =>
      ({
        ...base,
        id,
        readAt,
        type: "client_plan_pause",
        title: "Plan en pausa",
        message: "Ana puso en pausa el plan de Andrea hasta el 20 dic.",
      }) as NotificationDto;
    const split = splitStaffNotices(
      [payment("b", "pending"), pause("new", null), pause("old", "2026-11-26T16:50:00.000Z")],
      now,
    );

    expect(split.pending.map((item) => item.id)).toEqual(["new", "b"]);
    expect(split.decided.map((item) => item.id)).toEqual(["old"]);
    expect(split.rest).toEqual([]);
    expect(reviewLine(pause("new", null), now)).toEqual({
      title: "Plan en pausa",
      detail: "Ana puso en pausa el plan de Andrea hasta el 20 dic.",
      time: sent,
    });
    expect(notificationIcon("client_plan_pause")).toBe("circlePause");
  });

  it("says whose receipt waits, for which plan and how much", () => {
    expect(reviewLine(payment("b", "pending"), now)).toEqual({
      title: "Comprobante por revisar",
      detail: "Ana Pérez · Trimestral 36 clases · Bs 1.862",
      time: sent,
    });
    // E-F07: «14 al 20 dic», no weekdays, its days whole on one line.
    expect(reviewLine(freeze("pending"), now)).toEqual({
      title: "Pausa por revisar",
      detail: "Lucía Fernández · Trimestral 36 clases · 23\u00a0al\u00a029\u00a0nov",
      time: sent,
    });
  });

  // V07-04 (01-V07-04): a nutrition payment about to lapse is the first to review.
  describe("a payment about to lapse", () => {
    const expiring = (
      id: string,
      expiresAt: string | null | undefined,
      outcome: "pending" | "approved" = "pending",
    ): NotificationDto => {
      const receipt = payment(
        id,
        outcome,
        outcome === "pending" ? null : { by: "Ana Torres", at: "2026-11-26T16:50:00.000Z" },
      );
      return {
        ...receipt,
        type: "payment_expiring",
        title: "Un pago vence hoy a las 16:00",
        message: "Revísalo antes de esa hora.",
        review: { ...receipt.review, planName: "Evaluación nutricional", expiresAt },
      } as NotificationDto;
    };
    const salary = { ...base, id: "salary", type: "salaries_due" } as NotificationDto;
    const ids = (items: NotificationDto[]) => items.map((item) => item.id);

    it("leads «Por revisar», the soonest first, over salaries and the rest", () => {
      const split = splitStaffNotices(
        [
          salary,
          payment("b", "pending"),
          expiring("later", "2026-11-27T14:00:00.000Z"),
          expiring("sooner", "2026-11-26T20:00:00.000Z"),
        ],
        now,
      );
      expect(ids(split.pending)).toEqual(["sooner", "later", "salary", "b"]);
    });

    it.each([
      ["2026-11-26T20:00:00.000Z", "Vence hoy a las 16:00"],
      // 01:30 UTC of the 27th is still the evening of the 26th in La Paz.
      ["2026-11-27T01:30:00.000Z", "Vence hoy a las 21:30"],
      ["2026-11-27T14:00:00.000Z", "Vence mañana a las 10:00"],
    ])("says when it lapses in La Paz (%s)", (expiresAt, lapse) => {
      expect(reviewLine(expiring("e", expiresAt), now)).toEqual({
        title: "Comprobante por revisar",
        detail: "Ana Pérez · Evaluación nutricional · Bs 1.862",
        time: `${lapse} · ${sent}`,
      });
    });

    it.each([["2026-11-26T17:00:00.000Z"], ["2026-11-26T12:00:00.000Z"], [null], [undefined]])(
      "stops saying it lapses, and stops leading, once it has (%s)",
      (expiresAt) => {
        const past = expiring("past", expiresAt);
        expect(reviewLine(past, now).time).toBe(sent);
        expect(ids(splitStaffNotices([salary, past], now).pending)).toEqual(["salary", "past"]);
      },
    );

    it("goes down with the reviewed ones once decided", () => {
      const decided = expiring("d", "2026-11-26T20:00:00.000Z", "approved");
      expect(ids(splitStaffNotices([decided], now).decided)).toEqual(["d"]);
      expect(reviewLine(decided, now)).toEqual({
        title: "Pago confirmado por Ana",
        time: "Hace 10 minutos",
        detail: "Ana Pérez · Evaluación nutricional · Bs 1.862",
      });
    });

    it("draws the bill, as every receipt does", () => {
      expect(notificationIcon("payment_expiring")).toBe("money");
    });
  });

  it("says how a review was decided and by whom", () => {
    expect(
      reviewLine(
        payment("a", "approved", { by: "Gabriela Rojas", at: "2026-11-26T16:50:00.000Z" }),
        now,
      ),
    ).toEqual({
      title: "Pago confirmado por Gabriela",
      time: "Hace 10 minutos",
      detail: "Ana Pérez · Trimestral 36 clases · Bs 1.862",
    });
    expect(
      reviewLine(
        payment("r", "rejected", { by: "Ana Torres", at: "2026-11-26T16:50:00.000Z" }),
        now,
      ).title,
    ).toBe("Pago rechazado por Ana");
    expect(reviewLine(freeze("approved"), now)).toEqual({
      title: "Pausa aprobada por Ana",
      time: "Hace 2 días",
      detail: "Lucía Fernández · Del lun 23 al dom 29 nov",
    });
  });

  it("says a refused Freeze was «rechazada»", () => {
    const decided = freeze("approved");
    const review = { ...decided.review!, outcome: "rejected" as const };
    expect(reviewLine({ ...decided, review }, now).title).toBe("Pausa rechazada por Ana");
  });

  it("says a withdrawn Freeze was withdrawn, by nobody (E-F07a)", () => {
    const withdrawn = freeze("approved");
    const review = { ...withdrawn.review!, outcome: "withdrawn" as const, decidedByName: null };
    expect(reviewLine({ ...withdrawn, review }, now).title).toBe("Pausa retirada");
  });

  // Audit 2-176: a payment that expired on its own was decided by nobody.
  it("leaves «por» out when nobody decided it", () => {
    const refused = freeze("approved");
    const review = { ...refused.review!, outcome: "rejected" as const, decidedByName: null };
    expect(reviewLine({ ...refused, review }, now).title).toBe("Pausa rechazada");
  });

  it("shows the freeze range across months without weekdays", () => {
    const pending = freeze("pending");
    const review = { ...pending.review!, startsOn: "2026-11-30", endsOn: "2026-12-05" };
    expect(reviewLine({ ...pending, review }, now).detail).toBe(
      "Lucía Fernández · Trimestral 36 clases · 30\u00a0nov\u00a0al\u00a05\u00a0dic",
    );
  });

  // E-F07: the three round 2 reviews sit on top of «Por revisar». Their
  // structured lines need BG-8, so they read the notice's own words.
  it("puts attendance, days-off and sale-mistake notices on top of the pending ones", () => {
    const plain = (id: string, type: string, title: string, message: string) =>
      ({ ...base, id, type, title, message }) as NotificationDto;
    const split = splitStaffNotices(
      [
        payment("b", "pending"),
        plain("s", "sale_mistake_reported", "Venta con error", "Avisaron un error en la venta."),
        plain("d", "day_off_requested", "Días libres por aprobar", "Gabriela pidió días libres."),
        plain("r", "attendance_review", "Asistencia por revisar", "Daniela marcó asistencia."),
      ],
      now,
    );

    expect(split.pending.map((item) => item.id)).toEqual(["s", "d", "r", "b"]);
    expect(reviewLine(split.pending[2]!, now)).toEqual({
      title: "Asistencia por revisar",
      detail: "Daniela marcó asistencia.",
      time: sent,
    });
  });

  // AFT-027 (E-F07p): what became payable and what a missing Attendance
  // holds sit first in «Por revisar», what they are for over whose they are.
  it("puts the salary notices on top of «Por revisar», title first", () => {
    const plain = (id: string, type: string, title: string, message: string) =>
      ({ ...base, id, type, title, message }) as NotificationDto;
    const split = splitStaffNotices(
      [
        plain("r", "attendance_review", "Asistencia por revisar", "Daniela marcó asistencia."),
        plain("d", "salaries_due", "Sueldos por pagar · Bs 880", "Mónica ya se puede pagar"),
        plain(
          "h",
          "salary_held",
          "Andrea Suárez · 1–15 dic",
          "Sueldo sin revisar · falta 1 asistencia",
        ),
        payment("b", "pending"),
      ],
      now,
    );

    expect(split.pending.map((item) => item.id)).toEqual(["d", "h", "r", "b"]);
    expect(reviewLine(split.pending[1]!, now)).toEqual({
      title: "Sueldo sin revisar",
      detail: "Andrea Suárez · 1–15 dic · falta 1 asistencia",
      time: sent,
    });
  });

  it("moves what is already settled under the decided ones (audit 2-175)", () => {
    const plain = (id: string, type: string, resolved?: boolean) =>
      ({ ...base, id, type, title: "t", message: "m", resolved }) as NotificationDto;
    const split = splitStaffNotices(
      [
        plain("a", "salaries_due", true),
        plain("b", "day_off_requested", true),
        plain("c", "attendance_review", false),
        plain("d", "salary_held"),
      ],
      now,
    );

    expect(split.pending.map((item) => item.id)).toEqual(["d", "c"]);
    expect(split.decided.map((item) => item.id)).toEqual(["a", "b"]);
  });

  it("says who wrote a comment and how it begins", () => {
    const notice = {
      ...base,
      id: "f1",
      type: "feedback_received",
      createdAt: "2026-11-26T16:40:00.000Z",
      feedback: {
        feedbackId: "feedback-1",
        authorName: "Ana Pérez",
        type: "problem",
        app: "client",
        excerpt: "No encuentro dónde ver mi lista de espera desde Inicio…",
      },
    } as NotificationDto;

    expect(feedbackLine(notice, now)).toEqual({
      title: "Ana Pérez · Problema: «No encuentro dónde ver mi lista de espera desde Inicio…»",
      detail: "App de clientas · Hace 20 minutos",
    });
  });
});
