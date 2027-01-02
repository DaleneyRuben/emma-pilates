import type { ContactAlertItemDto } from "@pilates/api-contracts";

import { contactAlert, loggedContact } from "../test-support/usability-fixtures";
import {
  contactCountLabel,
  contactEntryLine,
  contactHistoryTitle,
  contactLoggedTitle,
  contactNoteQuote,
  contactOutcomeLabels,
  contactRowLine,
  contactUnreachable,
  sortContactAlerts,
} from "./contact-list-copy";

const item = (over: Partial<ContactAlertItemDto>): ContactAlertItemDto =>
  contactAlert({ clientId: "client-x", name: "Clienta", ...over });

// Design principles §3.7 and OQ-20 (a): one line per row, the top reason.
describe("contactRowLine", () => {
  it("names a new Client's first reason after «Nueva»", () => {
    expect(contactRowLine(item({ reasons: ["no_booking_7_days"] }))).toBe(
      "Nueva · 7 días sin reservar",
    );
    expect(
      contactRowLine(
        item({ reasons: ["fewer_than_4_classes_in_first_30_days", "no_booking_7_days"] }),
      ),
    ).toBe("Nueva · 7 días sin reservar");
    expect(contactRowLine(item({ reasons: ["fewer_than_2_classes_by_day_15"] }))).toBe(
      "Nueva · pocas clases en 15 días",
    );
    expect(contactRowLine(item({ reasons: ["fewer_than_4_classes_in_first_30_days"] }))).toBe(
      "Nueva · pocas clases este mes",
    );
  });

  // Audit finding 3-A11-03: the reason holds later too, but she is not new.
  it("leaves «Nueva» out after her first 90 days", () => {
    expect(contactRowLine(item({ isNew: false, reasons: ["no_booking_7_days"] }))).toBe(
      "7 días sin reservar",
    );
    // STA-038: alone it starts the line, so with a capital.
    expect(
      contactRowLine(item({ isNew: false, reasons: ["fewer_than_4_classes_in_first_30_days"] })),
    ).toBe("Pocas clases este mes");
  });

  it("says when her plan ends or ended", () => {
    expect(
      contactRowLine(
        item({ reasons: [], planReasons: ["plan_ends_within_5_days"], planEndsOn: "2026-12-01" }),
      ),
    ).toBe("Vence el mar 1 dic");
    expect(
      contactRowLine(
        item({ reasons: [], planReasons: ["plan_expired_not_renewed"], planEndsOn: "2026-11-18" }),
      ),
    ).toBe("Venció el mié 18 nov");
  });

  it("puts a plan about to end before her first-days reasons", () => {
    expect(
      contactRowLine(
        item({
          reasons: ["no_booking_7_days"],
          planReasons: ["plan_ends_within_5_days"],
          planEndsOn: "2026-12-01",
        }),
      ),
    ).toBe("Vence el mar 1 dic");
  });
});

// OQ-20 (a): the plan ending soonest first, then the new ones, the expired last.
describe("sortContactAlerts", () => {
  it("orders by urgency", () => {
    const expired = item({
      clientId: "expired",
      reasons: [],
      planReasons: ["plan_expired_not_renewed"],
      planEndsOn: "2026-11-18",
    });
    const endsLater = item({
      clientId: "ends-later",
      reasons: [],
      planReasons: ["plan_ends_within_5_days"],
      planEndsOn: "2026-12-03",
    });
    const endsSooner = item({
      clientId: "ends-sooner",
      reasons: [],
      planReasons: ["plan_ends_within_5_days"],
      planEndsOn: "2026-12-01",
    });
    const newer = item({ clientId: "newer", startedOn: "2026-11-20" });
    const older = item({ clientId: "older", startedOn: "2026-11-02" });

    expect(
      sortContactAlerts([expired, newer, endsLater, older, endsSooner]).map((c) => c.clientId),
    ).toEqual(["ends-sooner", "ends-later", "older", "newer", "expired"]);
  });
});

// E-K03, E-K03a, E-C14a: why there is no WhatsApp for her.
describe("contactUnreachable", () => {
  it("says she has no phone, or which number is incomplete", () => {
    expect(contactUnreachable(null)).toEqual({ kind: "none" });
    expect(contactUnreachable("  ")).toEqual({ kind: "none" });
    expect(contactUnreachable("7012345")).toEqual({
      kind: "incomplete",
      line: "Celular 7012345 incompleto: háblale en el estudio.",
    });
    expect(contactUnreachable("+591 70077007")).toBeNull();
  });
});

describe("contact outcomes", () => {
  it("names the five outcomes as the K07 chips do", () => {
    expect(Object.values(contactOutcomeLabels)).toEqual([
      "Respondió",
      "No respondió",
      "Va a renovar",
      "No le interesa",
      "Va a reservar",
    ]);
  });

  // E-K04.
  it("titles the logged notice with the outcome", () => {
    expect(contactLoggedTitle("will_renew")).toBe("Contacto anotado · Va a renovar");
  });

  // E-C14: «Respondió · jue 19 nov · Ana Méndez».
  it("reads her latest contact on the ficha", () => {
    const entry = loggedContact({
      outcome: "responded",
      contactedAt: "2026-11-19T15:00:00.000Z",
      contactedByName: "Ana Méndez",
    });
    expect(contactEntryLine(entry)).toBe("Respondió · jue 19 nov · Ana Méndez");
    expect(contactEntryLine({ ...entry, contactedByName: null })).toBe("Respondió · jue 19 nov");
  });

  // E-C16: «jue 19 nov · Respondió», the note in «», «3 contactos».
  it("reads a history row", () => {
    const entry = loggedContact({
      outcome: "responded",
      contactedAt: "2026-11-19T15:00:00.000Z",
      note: "Dice que reserva la semana que viene.",
    });
    expect(contactHistoryTitle(entry)).toBe("jue 19 nov · Respondió");
    expect(contactNoteQuote(entry.note)).toBe("«Dice que reserva la semana que viene.»");
    expect(contactNoteQuote(null)).toBeNull();
    expect(contactNoteQuote("   ")).toBeNull();
    expect(contactCountLabel(3)).toBe("3 contactos");
    expect(contactCountLabel(1)).toBe("1 contacto");
  });
});
