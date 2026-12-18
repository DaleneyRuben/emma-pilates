import {
  andreaQuincena,
  danielaShortPaid,
  danielaWeek,
  december,
  gabrielaPaid,
  marianaEvaluation,
  monicaDay,
  monicaPaid,
  paulaDecember,
  valeriaEvaluation,
} from "../../../test/staff-pay-december-fixtures";
import { daniela, staffPayRow } from "../../../test/staff-pay-fixtures";
import {
  calculatedHelp,
  laterNote,
  panelLine,
  owedSummary,
  paidNote,
  peopleIn,
  roleLine,
  rowSummary,
  standingText,
} from "./staff-pay-format";

const running = (row: typeof monicaDay, periodEnd: string) => ({
  ...row,
  standing: "later" as const,
  statement: { ...row.statement, periodEnd, approvableOn: periodEnd },
});

// AFT-027 (follow-ups 339, 339a and 339b, RW-sueldos-por-periodo): each row
// names its period, and each Evaluation of the Nutritionist is its own.
describe("staff pay wording by period", () => {
  it("names the period after the Role, and the Evaluation in what she is owed", () => {
    expect(roleLine(danielaWeek, undefined)).toBe(
      "Instructora · Semana 7–13 dic",
    );
    expect(roleLine(monicaDay, undefined)).toBe(
      "Instructora · Miércoles 16 dic",
    );
    expect(roleLine(paulaDecember, undefined)).toBe("Coordinadora · Diciembre");
    expect(roleLine(valeriaEvaluation, undefined)).toBe("Nutricionista");
    expect(roleLine(daniela, undefined)).toBe("Instructora");

    expect(rowSummary(danielaWeek)).toBe("10 clases");
    expect(rowSummary(andreaQuincena)).toBe("19 clases");
    expect(rowSummary(valeriaEvaluation)).toBe(
      "Evaluación de Valeria Quiroga, mié 16 dic",
    );
    expect(rowSummary(marianaEvaluation)).toBe(
      "Evaluación de Mariana Peña, mié 16 dic",
    );
    expect(rowSummary(paulaDecember)).toBe(
      "Base Bs 3.500 y 5 clientas nuevas; el bono se calcula el 8 ene",
    );
  });

  it("says a closed period waits for its Attendance", () => {
    expect(standingText(andreaQuincena)).toBe("Falta 1 asistencia");
    const two = staffPayRow(
      "a",
      "Andrea Suárez",
      "trainer",
      [
        { kind: "attendance_pending", detail: "", amountCentavos: 0 },
        { kind: "attendance_pending", detail: "", amountCentavos: 0 },
      ],
      { standing: "later" },
    );
    expect(standingText(two)).toBe("Faltan 2 asistencias");
    const inReview = staffPayRow(
      "r",
      "Andrea Suárez",
      "trainer",
      [{ kind: "attendance_in_review", detail: "", amountCentavos: 0 }],
      { standing: "later" },
    );
    expect(standingText(inReview)).toBe("Asistencia en revisión");
    expect(standingText(paulaDecember)).toBe("Se paga desde el 8 ene");
  });

  it("pays one Evaluation whatever its mark", () => {
    expect(owedSummary(marianaEvaluation, { missed: true })).toBe(
      "1 evaluación × Bs 50",
    );
    expect(calculatedHelp(marianaEvaluation)).toBe(
      "Calculado: 1 evaluación × Bs 50. Se paga con «Asistió», «Faltó» o sin marcar. Puedes cambiarlo.",
    );
    expect(panelLine(marianaEvaluation, undefined)).toBe(
      "Nutricionista · evaluación del mié 16 dic",
    );
    expect(panelLine(danielaWeek, undefined)).toBe(
      "Instructora · Semana 7–13 dic",
    );
    expect(panelLine(daniela, undefined)).toBe(
      "Instructora · Noviembre de 2026",
    );
  });

  it("counts people, not payments, on the cards", () => {
    const rows = december().rows;
    expect(peopleIn(rows.filter((row) => row.standing === "to_pay"))).toBe(3);
    expect(
      paidNote([monicaPaid, danielaShortPaid, gabrielaPaid], "2026-12"),
    ).toBe("3 personas · períodos de diciembre");
    expect(paidNote([], "2026-12")).toBe("Nadie");
  });

  it("names who waits for Attendance and how many periods still run", () => {
    const today = "2026-12-17";
    expect(
      laterNote(
        [
          andreaQuincena,
          running(monicaDay, "2026-12-18"),
          running(danielaWeek, "2026-12-21"),
          running(andreaQuincena, "2027-01-01"),
          paulaDecember,
        ].map((row, index) =>
          index === 3
            ? { ...row, statement: { ...row.statement, lines: [] } }
            : row,
        ),
        today,
      ),
    ).toBe("Andrea espera 1 asistencia · 4 períodos en curso");
    expect(laterNote([running(monicaDay, "2026-12-18")], today)).toBe(
      "1 período en curso",
    );
    expect(laterNote([paulaDecember], "2027-01-03")).toBe(
      "Paula · su bono espera las renovaciones",
    );
  });
});
