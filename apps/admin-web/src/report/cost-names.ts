import type { MonthCostLineDto } from "@pilates/api-contracts";

export type CostLine = MonthCostLineDto;

/** What a cost is called: its category, or whose pay it is. */
export const costName = (line: CostLine): string =>
  ({
    expense: line.name ?? "",
    salaries: "Sueldos de recepción y coordinación",
    trainers: "Instructoras",
    nutritionist: "Nutricionista",
  })[line.kind];
