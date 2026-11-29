import {
  camilaTorres,
  daniela,
  lucia,
  paula,
  sofiaMercado,
  staffPayRow,
  valeria,
} from "../../../test/staff-pay-fixtures";
import {
  calculatedHelp,
  laterNote,
  owedSummary,
  payoutQrText,
  peopleCount,
  standingText,
} from "./staff-pay-format";

// RW-sueldos-personal: what each row of Sueldos › Personal says.
describe("staff pay wording", () => {
  it("sums up what each Role is owed", () => {
    expect(owedSummary(daniela)).toBe("22 clases");
    expect(owedSummary(sofiaMercado)).toBe("9 evaluaciones × Bs 50");
    expect(owedSummary(valeria)).toBe("Sueldo mensual");
    expect(owedSummary(paula)).toBe("Base Bs 3.500, 6 clientas nuevas y bono");
  });

  it("names one class, one new Client and a Coordinator without extras", () => {
    const one = staffPayRow("one", "Ema Paz", "trainer", [
      { kind: "class", detail: "lun 2 nov", amountCentavos: 6_500 },
    ]);
    expect(owedSummary(one)).toBe("1 clase");
    const coordinator = (kinds: ("new_client" | "bonus")[]) =>
      owedSummary(
        staffPayRow("c", "Paula Vargas", "coordinator", [
          { kind: "base", detail: "Base", amountCentavos: 350_000 },
          ...kinds.map((kind) => ({ kind, detail: "", amountCentavos: 5_000 })),
        ]),
      );
    expect(coordinator([])).toBe("Base Bs 3.500");
    expect(coordinator(["new_client"])).toBe("Base Bs 3.500 y 1 clienta nueva");
    expect(coordinator(["bonus"])).toBe("Base Bs 3.500 y bono");
  });

  it("adds what else a Trainer is paid and leaves out a missing base", () => {
    const trainer = (kinds: ("class" | "minimum_not_met" | "commission")[]) =>
      owedSummary(
        staffPayRow(
          "t",
          "Ema Paz",
          "trainer",
          kinds.map((kind) => ({ kind, detail: "", amountCentavos: 2_500 })),
        ),
      );
    expect(trainer(["minimum_not_met", "minimum_not_met"])).toBe(
      "2 canceladas por mínimo",
    );
    expect(trainer(["class", "class", "minimum_not_met", "commission"])).toBe(
      "2 clases, 1 cancelada por mínimo y 1 comisión",
    );
    expect(trainer([])).toBe("Sin clases");
    expect(
      owedSummary(
        staffPayRow("c", "Paula Vargas", "coordinator", [
          { kind: "new_client", detail: "", amountCentavos: 5_000 },
        ]),
      ),
    ).toBe("1 clienta nueva");
  });

  it("counts the evaluations the Client missed only in the panel", () => {
    expect(owedSummary(sofiaMercado, { missed: true })).toBe(
      "9 evaluaciones × Bs 50 (1 no vino)",
    );
    expect(owedSummary(daniela, { missed: true })).toBe("22 clases");
  });

  it("tells how the amount was calculated", () => {
    expect(calculatedHelp(sofiaMercado)).toBe(
      "Calculado: 9 evaluaciones × Bs 50. Puedes cambiarlo.",
    );
    expect(calculatedHelp(valeria)).toBe(
      "Calculado: sueldo mensual. Puedes cambiarlo.",
    );
  });

  it("says each row's state and QR", () => {
    expect(standingText(daniela)).toBe("Por pagar");
    expect(standingText(lucia)).toBe("Pagado el mié 25 nov");
    expect(standingText(paula)).toBe("Se paga desde el 8 dic");
    expect(payoutQrText(daniela.payoutQr)).toBe("Listo");
    expect(payoutQrText(camilaTorres.payoutQr)).toBe("Tiene un problema");
    expect(payoutQrText(valeria.payoutQr)).toBe("Sin subir");
  });

  it("counts people and names who waits", () => {
    expect(peopleCount(0)).toBe("Nadie");
    expect(peopleCount(1)).toBe("1 persona");
    expect(peopleCount(4)).toBe("4 personas");
    expect(laterNote([paula])).toBe("Paula · su bono espera las renovaciones");
    expect(laterNote([{ ...daniela, standing: "later" as const }])).toBe(
      "Daniela · se paga desde el 1 dic",
    );
    expect(laterNote([paula, { ...daniela, standing: "later" as const }])).toBe(
      "Paula y Daniela",
    );
    expect(laterNote([])).toBe("Nadie");
  });
});
