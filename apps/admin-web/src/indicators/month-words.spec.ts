import type { MonthKpisDto } from "@pilates/api-contracts";
import {
  classesWords,
  clientsWords,
  monthWords,
  placesWords,
  renewalWords,
} from "./month-words";

const now = monthWords("2026-11", "2026-11");
const past = monthWords("2026-10", "2026-11");
const kpis = (some: Partial<MonthKpisDto>) =>
  ({
    sessionsHeld: 84,
    occupancyPercent: 72,
    activeClients: 41,
    renewedClients: 17,
    renewalBase: 25,
    minimumCancellations: 10,
    ...some,
  }) as MonthKpisDto;
const said = ({ lines }: { lines: readonly string[] }) => lines.join(" ");

describe("9F: the month in words", () => {
  it.each([
    [72, 7, "De cada 10 lugares, 7 se reservaron"],
    [12, 1, "De cada 10 lugares, 1 se reservó"],
    [94, 9, "De cada 10 lugares, 9 se reservaron"],
    [95, 9, "Casi todos los lugares se reservaron"],
    [99, 9, "Casi todos los lugares se reservaron"],
    [100, 10, "Todos los lugares se reservaron"],
    [5, 1, "De cada 10 lugares, 1 se reservó"],
    [4, 0, "De cada 100 lugares, 4 se reservaron"],
    [1, 0, "De cada 100 lugares, 1 se reservó"],
    [0, 0, "No se reservó ningún lugar"],
  ])("says %d %% of the places with %d dots", (percent, full, words) => {
    const places = placesWords(kpis({ occupancyPercent: percent }), now);
    expect(places.full).toBe(full);
    expect(places.half).toBe(percent >= 95 && percent < 100);
    expect(said(places)).toBe(words);
  });

  it("says a month without classes", () => {
    const none = kpis({ sessionsHeld: 0, minimumCancellations: 0 });
    expect(said(placesWords(none, past))).toBe(
      "No se dieron clases en octubre",
    );
    expect(classesWords(none, past)).toEqual({
      held: "No se dieron clases en octubre.",
      cancelled: null,
    });
  });

  it("counts the Clients with a plan", () => {
    expect(clientsWords(kpis({}), now).join(" ")).toBe(
      "clientas tuvieron plan este mes",
    );
    expect(clientsWords(kpis({ activeClients: 1 }), past).join(" ")).toBe(
      "clienta tuvo plan en octubre",
    );
  });

  it("says the plans that ended and went on, in the month's tense", () => {
    expect(said(renewalWords(kpis({}), now))).toBe(
      "De 25 planes que terminan, 17 siguieron con otro",
    );
    expect(said(renewalWords(kpis({}), past))).toBe(
      "De 25 planes que terminaron, 17 siguieron con otro",
    );
    expect(
      said(renewalWords(kpis({ renewalBase: 1, renewedClients: 1 }), now)),
    ).toBe("De 1 plan que termina, 1 siguió con otro");
  });

  it("writes the number instead of more than 30 dots", () => {
    const many = renewalWords(
      kpis({ renewalBase: 58, renewedClients: 41 }),
      now,
    );
    expect(many.figure).toBe("41 de 58");
    expect(said(many)).toBe("planes que terminan este mes siguieron con otro");
    expect(renewalWords(kpis({ renewalBase: 30 }), now).figure).toBeNull();
  });

  it("says when no plan ends", () => {
    const none = { renewalBase: 0, renewedClients: 0 };
    const words = renewalWords(kpis(none), now);
    expect(`${words.figure} ${said(words)}`).toBe("0 planes terminan este mes");
    expect(said(renewalWords(kpis(none), past))).toBe(
      "planes terminaron en octubre",
    );
  });

  it("does not guess the plans that ended when the server does not say", () => {
    const words = renewalWords(kpis({ renewalBase: undefined }), now);
    expect(`${words.figure} ${said(words)}`).toBe("— planes terminan este mes");
  });

  it("says the classes held and the ones too few booked", () => {
    expect(classesWords(kpis({}), now)).toEqual({
      held: "En noviembre se dieron 84 clases.",
      cancelled: "Otras 10 se cancelaron porque hubo pocas reservas.",
    });
    expect(
      classesWords(kpis({ sessionsHeld: 1, minimumCancellations: 1 }), now),
    ).toEqual({
      held: "En noviembre se dio 1 clase.",
      cancelled: "Otra se canceló porque hubo pocas reservas.",
    });
    expect(
      classesWords(kpis({ sessionsHeld: 0, minimumCancellations: 3 }), now),
    ).toEqual({
      held: "No se dieron clases en noviembre.",
      cancelled: "3 se cancelaron porque hubo pocas reservas.",
    });
  });
});
