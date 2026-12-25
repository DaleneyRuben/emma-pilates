import { formatListDate } from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import type { SearchChange } from "../catalog/catalog-search";
import { PageHeader } from "../components/page/page-header";
import { LoadingTiles } from "../components/page/loading-tiles";
import { QueryFailure } from "../components/page/query-failure";
import { EmptyCard } from "../components/ui/empty-card";
import { MapPin } from "../components/ui/icons";
import { ListFilter } from "../components/table/list-filter";
import { useKnownOption } from "../components/table/use-known-option";
import { boliviaMonth, boliviaToday } from "../lib/bolivia-time";
import {
  segmentClass,
  segmentCurrentClass,
  segmentedBarClass,
} from "../components/ui/segmented";
import { cn } from "../lib/cn";
import { FinancePanel } from "./finance-panel";
import { incomeRows } from "./income-rows";
import { MonthChart } from "./month-chart";
import {
  expenseReportQueryOptions,
  incomeReportQueryOptions,
  reportBranchesQueryOptions,
} from "./report-queries";
import { ReportBlock } from "./report-block";
import { ComparisonTable } from "./report-comparison";
import { useMonthComparison } from "./use-month-comparison";
import { ReportPeriodPicker } from "./report-period-picker";
import { monthTotals, reportMonths } from "./report-range";
import { resolveReportRange, type ReportSearch } from "./report-search";
import { CategoryTable, MonthTable } from "./report-tables";
import { ReportTiles } from "./report-tiles";
import { RevenueSection } from "./revenue-section";
import { VoidedSales } from "./voided-sales";

function ReportTabs({
  vista,
  onChange,
}: {
  vista: ReportSearch["vista"];
  onChange: (vista: ReportSearch["vista"]) => void;
}) {
  const tabs = [
    { value: "reporte", label: "Entró y salió" },
    { value: "finanzas", label: "Meta del mes" },
  ] as const;
  return (
    <div
      role="tablist"
      aria-label="Vistas del reporte"
      className={cn(segmentedBarClass, "md:w-[300px]")}
    >
      {tabs.map((tab) => {
        const selected = vista === tab.value;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(tab.value)}
            className={cn(segmentClass, selected && segmentCurrentClass)}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

// 9F: Entró, Salió and Quedó; the month against the month before, or the
// months one by one; what was spent, and what is paid for days to come.
// AW16: confirmed income (Booking & Membership) against Expenses and Salary
// Payments (Back Office) for a Bolivia date range, for every Branch or one.
// Its own selector adds «Todas las sucursales» (the shell's is replaced).
export function ReportPage({
  search,
  onSearchChange,
}: {
  search: ReportSearch;
  onSearchChange: SearchChange<ReportSearch>;
}) {
  const today = boliviaToday();
  const range = resolveReportRange(search, today);
  const finance = search.vista === "finanzas";
  const branches = useQuery(reportBranchesQueryOptions());
  const branchId = search.branch === "all" ? undefined : search.branch;
  const branch = branches.data?.find((option) => option.id === branchId);
  // An address naming a Branch the studio does not have falls back to every
  // Branch, instead of a report headed «Sucursal» with no name.
  useKnownOption(branchId, branches.data, () =>
    onSearchChange({ branch: "all" }),
  );
  const income = useQuery({
    ...incomeReportQueryOptions(range, branchId),
    enabled: !finance,
  });
  const expenses = useQuery({
    ...expenseReportQueryOptions(range, branchId),
    enabled: !finance,
  });
  const comparison = useMonthComparison(range, today, branchId, !finance);
  const branchName = branchId === undefined ? undefined : (branch?.name ?? "");
  const failed = income.isError ? income : expenses.isError ? expenses : null;
  const scope =
    branchId === undefined
      ? "Todas las sucursales"
      : `Sucursal ${branch?.name ?? ""}`.trim();
  const months = reportMonths(range.from, range.to);
  const totals = monthTotals(
    months,
    income.data?.months ?? [],
    expenses.data?.months ?? [],
  );
  const still =
    income.data?.totalCentavos === 0 && expenses.data?.totalCentavos === 0;

  return (
    <article className="flex flex-col gap-3.5">
      <PageHeader
        title="Dinero"
        subtitle={
          finance
            ? undefined
            : `${formatListDate(range.from)} – ${formatListDate(range.to)} · ${scope}`
        }
      />
      {finance ? null : (
        <ReportPeriodPicker
          range={range}
          today={today}
          onChange={(next) => onSearchChange(next)}
        >
          <ListFilter
            label="Sucursal"
            icon={MapPin}
            value={search.branch}
            options={[
              { value: "all", label: "Todas" },
              ...(branches.data ?? []).map((option) => ({
                value: option.id,
                label:
                  option.archivedAt === null
                    ? option.name
                    : `${option.name} (archivada)`,
              })),
            ]}
            onChange={(value) => onSearchChange({ branch: value })}
          />
        </ReportPeriodPicker>
      )}
      <ReportTabs
        vista={search.vista}
        onChange={(vista) => onSearchChange({ vista })}
      />
      {finance ? (
        <div role="tabpanel" aria-label="Meta del mes">
          <FinancePanel
            month={search.month ?? boliviaMonth()}
            onMonthChange={(month) => onSearchChange({ month })}
          />
        </div>
      ) : null}
      {finance || branchId === undefined ? null : (
        <p className="rounded-tarjeta border border-borde bg-superficie px-[18px] py-3 tipo-cuerpo text-texto">
          Sueldos y QR: solo en «Todas las sucursales».
        </p>
      )}
      {finance ? null : failed !== null ? (
        <QueryFailure
          error={failed.error}
          what="el dinero"
          onRetry={() => {
            void income.refetch();
            void expenses.refetch();
          }}
        />
      ) : income.data === undefined || expenses.data === undefined ? (
        <LoadingTiles count={3}>Cargando el dinero…</LoadingTiles>
      ) : (
        <>
          <VoidedSales sales={income.data.voided} />
          <ReportTiles
            income={income.data}
            expenses={expenses.data}
            branchName={branchName}
            change={comparison.change}
          />
          {still ? (
            <EmptyCard>No entró ni salió dinero en estas fechas.</EmptyCard>
          ) : null}
          {months.length > 1 && !still ? (
            <ReportBlock title="Mes por mes">
              <MonthChart months={totals} />
              <MonthTable months={totals} />
            </ReportBlock>
          ) : null}
          <ComparisonTable
            comparison={comparison}
            allBranches={branchId === undefined}
          />
          <CategoryTable
            expenses={expenses.data}
            allBranches={branchId === undefined}
          />
        </>
      )}
      {finance ? null : (
        <RevenueSection
          month={range.to.slice(0, 7)}
          branchName={branchName}
          incomeRows={
            failed !== null || income.data === undefined
              ? []
              : incomeRows(income.data, branchName, comparison.change)
          }
        />
      )}
    </article>
  );
}
