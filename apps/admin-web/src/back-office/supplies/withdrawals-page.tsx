import { formatDateTime } from "@pilates/api-contracts";
import type { AdminSupplyDto, WithdrawalDto } from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import { createColumnHelper } from "@tanstack/react-table";
import { useId } from "react";
import { tightWithAsideQuery } from "../../catalog/catalog-page";
import type { SearchChange } from "../../catalog/catalog-search";
import { NoBranchPage } from "../../components/page/no-branch-page";
import { PageHeader } from "../../components/page/page-header";
import {
  LoadingNotice,
  QueryFailure,
} from "../../components/page/query-failure";
import { DataTable } from "../../components/table/data-table";
import type { RowCard } from "../../components/table/list-row";
import { ListFilter } from "../../components/table/list-filter";
import { countFormat, countedRange } from "../../components/table/pagination";
import { useKnownOption } from "../../components/table/use-known-option";
import { SummaryRow } from "../../components/panel/summary-rows";
import { IconDisc } from "../../components/ui/icon-disc";
import { CalendarDays, Package } from "../../components/ui/icons";
import { StatusPill } from "../../components/ui/status-pill";
import { cn } from "../../lib/cn";
import { addMonths, boliviaMonth, formatMonth } from "../../lib/bolivia-time";
import { archivedLast, namesById } from "../../lib/named";
import type { Branch } from "../../shell/branch/branch-context";
import { useBranchSelection } from "../../shell/branch/use-branch-selection";
import { unitsLabel } from "./supply-format";
import {
  everySupplyQueryOptions,
  withdrawalHistoryQueryOptions,
} from "./supply-queries";
import type { WithdrawalSearch } from "./supply-search";

type MovementKind = WithdrawalDto["kind"];

// Each filter's noun, singular and plural: the summary, the pager and the
// empty state all name what the filter shows.
const nouns: Record<MovementKind | "all", [string, string]> = {
  all: ["movimiento", "movimientos"],
  withdrawal: ["retiro", "retiros"],
  restock: ["reposición", "reposiciones"],
};
const counted = (count: number, kind: MovementKind | "all") =>
  nouns[kind][count === 1 ? 0 : 1];

const kindLabels: Record<MovementKind, string> = {
  withdrawal: "Retiro",
  restock: "Reposición",
};

const kindOptions = [
  { value: "all", label: "Todos" },
  { value: "withdrawal", label: "Retiros" },
  { value: "restock", label: "Reposiciones" },
] as const;

// What leaves is outlined and what comes in is solid.
function MovementPill({ kind }: { kind: MovementKind }) {
  return (
    <StatusPill tone={kind === "restock" ? "accion" : "neutral"}>
      {kindLabels[kind]}
    </StatusPill>
  );
}

const columns = createColumnHelper<WithdrawalDto>();

const movementColumns = [
  columns.accessor("supplyName", {
    header: "Insumo",
    cell: ({ getValue }) => (
      <span className="tipo-compacto-500">{getValue()}</span>
    ),
  }),
  columns.accessor("kind", {
    header: "Movimiento",
    cell: ({ getValue }) => <MovementPill kind={getValue()} />,
  }),
  columns.accessor("quantity", {
    header: "Cantidad",
    meta: { align: "right" },
    cell: ({ getValue }) => (
      <span className="tipo-titulo-bloque tabular">
        {countFormat.format(getValue())}
      </span>
    ),
  }),
  columns.accessor("recordedByName", {
    header: "Registró",
  }),
  columns.accessor("recordedAt", {
    header: "Fecha",
    cell: ({ getValue }) => (
      <span className="whitespace-nowrap tabular">
        {formatDateTime(getValue())}
      </span>
    ),
  }),
];

const movementCard = (movement: WithdrawalDto): RowCard => ({
  avatar: (
    <IconDisc>
      <Package size={20} aria-hidden="true" />
    </IconDisc>
  ),
  title: `${movement.supplyName} · ${kindLabels[movement.kind].toLowerCase()} de ${countFormat.format(movement.quantity)}`,
  lines: [
    `${movement.recordedByName} · ${formatDateTime(movement.recordedAt)}`,
  ],
});

// Active Supplies by name, then the archived ones, whose Withdrawals stay.
/** RW-insumos-movimientos: three years back, and the one an old link names. */
const monthOptions = (chosen: string, latest: string) => {
  const months = Array.from({ length: 36 }, (_, back) =>
    addMonths(latest, -back),
  );
  return (months.includes(chosen) ? months : [...months, chosen]).map(
    (month) => ({ value: month, label: formatMonth(month) }),
  );
};

const supplyOptions = (supplies: AdminSupplyDto[]) => [
  { value: "all", label: "Todos" },
  ...[...supplies].sort(archivedLast).map((supply) => ({
    value: supply.id,
    label:
      supply.archivedAt === null ? supply.name : `${supply.name} (archivado)`,
  })),
];

const summary = (
  count: number,
  kind: MovementKind | "all",
  month: string,
  supplyName?: string,
) =>
  `${countFormat.format(count)} ${counted(count, kind)}${
    supplyName === undefined ? "" : ` de ${supplyName}`
  } en ${formatMonth(month)}.`;

function EmptyHistory({ kind }: { kind: MovementKind | "all" }) {
  return (
    <span className="flex flex-col items-center gap-1">
      <span>Sin {nouns[kind][1]} en este rango.</span>
      <span>Prueba con otro mes o con todos los insumos.</span>
    </span>
  );
}

function BranchWithdrawals({
  branch,
  search,
  onSearchChange,
}: {
  branch: Branch;
  search: WithdrawalSearch;
  onSearchChange: SearchChange<WithdrawalSearch>;
}) {
  const totalsId = useId();
  const latest = boliviaMonth();
  const month = search.month ?? latest;
  const kind = search.kind ?? "all";
  const query = useQuery(
    withdrawalHistoryQueryOptions(branch.id, month, search),
  );
  const supplies = useQuery(everySupplyQueryOptions(branch.id));
  const supplyName =
    search.supplyId === undefined
      ? undefined
      : namesById(supplies.data?.items ?? []).get(search.supplyId);
  useKnownOption(search.supplyId, supplies.data?.items, () =>
    onSearchChange({ supplyId: undefined, page: 1 }),
  );

  return (
    <article className="flex flex-col gap-5">
      <PageHeader title="Insumos" subtitle={`Sucursal ${branch.name}`} />
      <div className="flex flex-wrap items-center gap-2.5">
        <ListFilter
          label="Mes"
          valueOnly
          icon={CalendarDays}
          value={month}
          options={monthOptions(month, latest)}
          onChange={(next) => onSearchChange({ month: next, page: 1 })}
        />
        <ListFilter
          label="Insumo"
          icon={Package}
          value={search.supplyId ?? "all"}
          options={supplyOptions(supplies.data?.items ?? [])}
          onChange={(value) =>
            onSearchChange({
              supplyId: value === "all" ? undefined : value,
              page: 1,
            })
          }
        />
        <ListFilter
          label="Movimiento"
          value={kind}
          options={kindOptions}
          onChange={(value) =>
            onSearchChange({
              kind: value === "all" ? undefined : value,
              page: 1,
            })
          }
        />
      </div>
      {query.isPending ? (
        <LoadingNotice rows={4}>Cargando movimientos…</LoadingNotice>
      ) : query.isError ? (
        <QueryFailure
          error={query.error}
          what="los movimientos"
          onRetry={() => void query.refetch()}
        />
      ) : (
        <div
          className={cn(
            "grid items-start gap-5",
            query.data.totals.length > 0 &&
              "md:grid-cols-[minmax(0,1fr)_300px]",
          )}
        >
          <div className="flex min-w-0 flex-col gap-3.5">
            {query.data.totalItems === 0 ? null : (
              <p className="tipo-compacto text-texto">
                {summary(query.data.totalItems, kind, month, supplyName)}
              </p>
            )}
            <DataTable
              columns={movementColumns}
              rows={query.data.items}
              rowId={(row) => row.id}
              emptyMessage={<EmptyHistory kind={kind} />}
              card={movementCard}
              rowsQuery={tightWithAsideQuery}
              template="minmax(0,1.3fr) 110px 80px minmax(0,1fr) 150px"
              columnGap={24}
              pagination={{
                page: search.page,
                pageSize: search.pageSize,
                totalItems: query.data.totalItems,
                onPageChange: (page) => onSearchChange({ page }),
                rangeLabel: (window) => countedRange(window, ...nouns[kind]),
              }}
            />
          </div>
          {query.data.totals.length === 0 ? null : (
            <section
              aria-labelledby={totalsId}
              className="flex flex-col gap-2 rounded-tarjeta border border-borde bg-superficie p-4 text-texto"
            >
              <h2 id={totalsId} className="tipo-etiqueta">
                Consumo del mes
              </h2>
              <dl className="flex flex-col divide-y divide-borde">
                {query.data.totals.map((total) => (
                  <SummaryRow
                    key={total.supplyId}
                    label={total.supplyName}
                    figure
                    wideLabel
                  >
                    <span className="whitespace-nowrap">
                      {unitsLabel(total.quantity)}
                    </span>
                  </SummaryRow>
                ))}
              </dl>
            </section>
          )}
        </div>
      )}
    </article>
  );
}

// AW31: the monthly consumption record (back-office/CONTEXT.md, Withdrawal),
// Insumos' second view, with the Restocks beside the
// Withdrawals and who recorded each (walkthrough finding 102). Nothing here
// is editable: movements are immutable once logged.
export function WithdrawalsPage({
  search,
  onSearchChange,
}: {
  search: WithdrawalSearch;
  onSearchChange: SearchChange<WithdrawalSearch>;
}) {
  const { selectedBranch, status } = useBranchSelection();
  if (selectedBranch === undefined) {
    return (
      <NoBranchPage
        title="Insumos"
        pending={status === "pending"}
        loadingMessage="Cargando movimientos…"
        emptyTitle="Sin sucursal"
        emptyMessage="Todavía no hay sucursales activas."
      />
    );
  }
  return (
    <BranchWithdrawals
      key={selectedBranch.id}
      branch={selectedBranch}
      search={search}
      onSearchChange={onSearchChange}
    />
  );
}
