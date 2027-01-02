import { Facts } from "../../components/ui/facts";
import { formatListDate } from "@pilates/api-contracts";
import type { CashCloseHistoryDto, CashDayDto } from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import type { SearchChange } from "../../catalog/catalog-search";
import { NoBranchPage } from "../../components/page/no-branch-page";
import { PageHeader } from "../../components/page/page-header";
import {
  LoadingNotice,
  QueryFailure,
} from "../../components/page/query-failure";
import { DataTable } from "../../components/table/data-table";
import { MonthStepper } from "../../components/table/month-stepper";
import { NeutralNotice } from "../../components/ui/neutral-notice";
import { boliviaMonth } from "../../lib/bolivia-time";
import type { Branch } from "../../shell/branch/branch-context";
import { useBranchSelection } from "../../shell/branch/use-branch-selection";
import {
  cashDayCard,
  cashDayColumns,
  cashDayRowProps,
  cashDayRowsQuery,
  cashDayTemplate,
  dayReasons,
} from "./cash-close-columns";
import { cashCloseHistoryQueryOptions } from "./cash-close-queries";
import type { CashCloseSearch } from "./cash-close-search";

const plural = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;

const summary = (history: CashCloseHistoryDto): string => {
  const sold = history.days.filter((day) => day.cashPaymentCount > 0).length;
  const closed = history.days.filter((day) => day.status === "closed").length;
  return [
    plural(sold, "día con ventas en efectivo", "días con ventas en efectivo"),
    plural(closed, "cerrado", "cerrados"),
    `${history.missingDays} sin cierre`,
  ].join(" · ");
};

function MissingNotice({ count }: { count: number }) {
  return (
    <NeutralNotice icon="alert">
      <strong className="tipo-compacto-500">
        {`${plural(count, "día", "días")} con ventas en efectivo sin cierre.`}
      </strong>{" "}
      Revisa con la asistente qué pasó esos días.
    </NeutralNotice>
  );
}

/** What changed a day's sales: voided ones, or one sold after its close. */
function DayNotices({ days }: { days: CashDayDto[] }) {
  const explained = days.flatMap((day) => {
    const reasons = dayReasons(day);
    return reasons.length === 0 ? [] : [{ day, reasons }];
  });
  if (explained.length === 0) return null;
  return (
    <NeutralNotice icon="info" still>
      {explained.map(({ day, reasons }) => (
        <span key={day.businessDate} className="block">
          <Facts>
            {[formatListDate(day.businessDate), ...reasons].join(" · ")}
          </Facts>
        </span>
      ))}
    </NeutralNotice>
  );
}

function EmptyMonth() {
  return (
    <span className="flex flex-col items-center gap-1">
      <span>No hubo ventas en efectivo ni cierres en este mes.</span>
      <span>Prueba con otro mes o con otra sucursal.</span>
    </span>
  );
}

function BranchCashCloses({
  branch,
  search,
  onSearchChange,
}: {
  branch: Branch;
  search: CashCloseSearch;
  onSearchChange: SearchChange<CashCloseSearch>;
}) {
  const latest = boliviaMonth();
  const month = search.month ?? latest;
  const query = useQuery(cashCloseHistoryQueryOptions(branch.id, month));

  return (
    <article className="flex flex-col gap-3.5 md:gap-5">
      <PageHeader title="Caja" subtitle={`Sucursal ${branch.name}`} />
      <MonthStepper
        month={month}
        latest={latest}
        onChange={(next) => onSearchChange({ month: next })}
      />
      {query.isPending ? (
        <LoadingNotice rows={4}>Cargando cierres de caja…</LoadingNotice>
      ) : query.isError ? (
        <QueryFailure
          error={query.error}
          what="los cierres de caja"
          onRetry={() => void query.refetch()}
        />
      ) : (
        <>
          {query.data.missingDays === 0 ? null : (
            <MissingNotice count={query.data.missingDays} />
          )}
          <DayNotices days={query.data.days} />
          <DataTable
            columns={cashDayColumns}
            rows={query.data.days}
            rowId={(day) => day.businessDate}
            rowProps={cashDayRowProps}
            card={cashDayCard}
            template={cashDayTemplate}
            columnGap={20}
            rowsQuery={cashDayRowsQuery}
            emptyMessage={<EmptyMonth />}
          />
          {query.data.days.length === 0 ? null : (
            <p className="tipo-secundario text-texto tabular">
              <Facts>{summary(query.data)}</Facts>
            </p>
          )}
        </>
      )}
    </article>
  );
}

// AW151: the Administrator's review of the daily Cash Closes (BKO-003). Read
// only: closes are made in the Staff app (S25) and never edited.
export function CashClosesPage({
  search,
  onSearchChange,
}: {
  search: CashCloseSearch;
  onSearchChange: SearchChange<CashCloseSearch>;
}) {
  const { selectedBranch, status } = useBranchSelection();
  if (selectedBranch === undefined) {
    return (
      <NoBranchPage
        title="Caja"
        pending={status === "pending"}
        loadingMessage="Cargando cierres de caja…"
        emptyTitle="Sin sucursal"
        emptyMessage="Todavía no hay sucursales activas."
      />
    );
  }
  return (
    <BranchCashCloses
      key={selectedBranch.id}
      branch={selectedBranch}
      search={search}
      onSearchChange={onSearchChange}
    />
  );
}
