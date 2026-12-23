import { costName, joinedCosts, unpaidCostName } from "./cost-names";

const expense = (name: string) => ({
  kind: "expense" as const,
  name,
  paidCentavos: 0,
  pendingCentavos: 100,
});

describe("joinedCosts", () => {
  it("reads as a phrase and keeps an acronym", () => {
    expect(joinedCosts([expense("Alquiler"), expense("Internet")])).toBe(
      "Alquiler e internet",
    );
    expect(joinedCosts([expense("Luz"), expense("AFP")])).toBe("Luz y AFP");
  });
});

describe("the pay of the staff", () => {
  const pay = (kind: "salaries" | "trainers" | "nutritionist") => ({
    kind,
    name: null,
    paidCentavos: 0,
    pendingCentavos: 100,
  });
  const costs = { registeredCentavos: 0, expectedCentavos: 100 };

  it("names the month of the salaries, when it is one", () => {
    const name = (salaryMonths?: string[]) =>
      costName(pay("salaries"), salaryMonths);
    expect(name(["2026-10-01"])).toBe(
      "Sueldos de octubre · recepción y coordinación",
    );
    expect(name(["2026-09-01", "2026-10-01"])).toBe(
      "Sueldos de recepción y coordinación",
    );
    expect(name()).toBe("Sueldos de recepción y coordinación");
  });

  it("counts the classes of a month that is over, exactly", () => {
    const name = (rest: object) =>
      unpaidCostName(pay("trainers"), { ...costs, ...rest });
    expect(
      name({
        unpaidClasses: 73,
        unpaidClassesEstimated: false,
        unpaidClassesMonth: "2026-10-01",
      }),
    ).toBe("Instructoras · 73 clases de octubre");
    expect(name({ unpaidClasses: 73, unpaidClassesEstimated: true })).toBe(
      "Instructoras · unas 73 clases",
    );
    expect(name({ unpaidClasses: 1, unpaidClassesEstimated: true })).toBe(
      "Instructoras · 1 clase",
    );
    expect(name({ unpaidClasses: 73, unpaidClassesMonth: null })).toBe(
      "Instructoras · 73 clases",
    );
    // A commission alone.
    expect(name({ unpaidClasses: 0 })).toBe("Instructoras");
  });

  it("counts the consultations and names the month still to pay", () => {
    expect(
      unpaidCostName(pay("nutritionist"), { ...costs, unpaidConsultations: 9 }),
    ).toBe("Nutricionista · 9 consultas");
    expect(
      unpaidCostName(pay("salaries"), {
        ...costs,
        unpaidSalaryMonths: ["2026-10-01"],
      }),
    ).toBe("Sueldos de octubre · recepción y coordinación");
  });
});
