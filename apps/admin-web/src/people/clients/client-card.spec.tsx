import { ana, lucia, sofia } from "../../test/people-fixtures";
import { clientCard } from "./client-card";

const linesOf = (client: Parameters<typeof clientCard>[0]) =>
  clientCard(client, () => undefined).lines;

// 3-A3-04: RW-clientas-cel's rows of Rocío Vargas and Fabiola Torrez.
describe("a Client's short row", () => {
  it("names the Plan that ended", () => {
    const expired = { ...sofia, lastPlanName: "4 clases" };
    expect(linesOf(expired)).toEqual([
      "4 clases · no le quedan clases",
      "Venció mar 30 jun",
    ]);
  });

  it("says only the day when the API does not name the Plan", () => {
    expect(linesOf(sofia)).toEqual(["Venció mar 30 jun"]);
  });

  it("says she bought an evaluation and no Plan", () => {
    const evaluated = {
      ...ana,
      accountStatus: "active" as const,
      hasPaidEvaluation: true,
    };
    expect(linesOf(evaluated)?.[0]).toBe("Sin plan · evaluación nutricional");
    expect(linesOf({ ...evaluated, accountStatus: "pending" })?.[0]).toBe(
      "Sin plan · pendiente de activación",
    );
  });

  it("does not mention an evaluation next to a Plan", () => {
    const both = { ...lucia, hasPaidEvaluation: true };
    expect(linesOf(both)?.[0]).toBe("Paquete de 8 clases · le quedan 5 de 8");
  });
});
