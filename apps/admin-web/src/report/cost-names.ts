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

const names = new Intl.ListFormat("es", { type: "conjunction" });

/** «Alquiler e internet». */
export const joinedCosts = (lines: readonly CostLine[]): string =>
  names.format(
    lines.map((line, index) => {
      const name = costName(line);
      // An acronym («AFP») keeps its capitals.
      return index === 0 || /^\p{Lu}{2}/u.test(name)
        ? name
        : `${name.charAt(0).toLowerCase()}${name.slice(1)}`;
    }),
  );
