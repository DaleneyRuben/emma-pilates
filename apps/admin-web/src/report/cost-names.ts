import type { MonthCostLineDto, MonthCostsDto } from "@pilates/api-contracts";
import { countFormat } from "../components/table/pagination";
import { monthName } from "../lib/bolivia-time";

export type CostLine = MonthCostLineDto;

// The pay counts in the month it is paid, so its name says the month worked.
const salariesName = (months: readonly string[] | undefined): string =>
  months?.length === 1 && months[0] !== undefined
    ? `Sueldos de ${monthName(months[0])} · recepción y coordinación`
    : "Sueldos de recepción y coordinación";

/** What a cost is called: its category, or whose pay it is. */
export const costName = (
  line: CostLine,
  salaryMonths?: readonly string[],
): string =>
  ({
    expense: line.name ?? "",
    salaries: salariesName(salaryMonths),
    trainers: "Instructoras",
    nutritionist: "Nutricionista",
  })[line.kind];

const counted = (count: number, one: string, many: string): string =>
  `${countFormat.format(count)} ${count === 1 ? one : many}`;

/** The same for what is still to pay, with how much of it there is. */
export const unpaidCostName = (
  line: CostLine,
  costs: MonthCostsDto,
): string => {
  const name = costName(line, costs.unpaidSalaryMonths);
  const classes = costs.unpaidClasses ?? 0;
  const consultations = costs.unpaidConsultations ?? 0;
  if (line.kind === "trainers" && classes > 0) {
    // «unas» while some of them are still to be given.
    const about = costs.unpaidClassesEstimated === true && classes > 1;
    const month = costs.unpaidClassesMonth ?? null;
    return `${name} · ${about ? "unas " : ""}${counted(classes, "clase", "clases")}${month === null ? "" : ` de ${monthName(month)}`}`;
  }
  return line.kind === "nutritionist" && consultations > 0
    ? `${name} · ${counted(consultations, "consulta", "consultas")}`
    : name;
};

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
