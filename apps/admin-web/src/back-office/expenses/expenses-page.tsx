import { formatDateTime, formatListDate } from "@pilates/api-contracts";
import type { AdminExpenseDto } from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import { createColumnHelper } from "@tanstack/react-table";
import { CatalogPage, RowOpener } from "../../catalog/catalog-page";
import type { SearchChange } from "../../catalog/catalog-search";
import { NoBranchPage } from "../../components/page/no-branch-page";
import { ListFilter } from "../../components/table/list-filter";
import { MonthStepper } from "../../components/table/month-stepper";
import { countedRange } from "../../components/table/pagination";
import { useKnownOption } from "../../components/table/use-known-option";
import { Banknote, Pencil } from "../../components/ui/icons";
import { IconDisc } from "../../components/ui/icon-disc";
import { TextLink } from "../../components/ui/text-link";
import type { RowCard } from "../../components/table/list-row";
import { StatusPill } from "../../components/ui/status-pill";
import { addMonths, boliviaMonth, formatMonth } from "../../lib/bolivia-time";
import { cn } from "../../lib/cn";
import { formatBolivianos } from "../../lib/money";
import type { Branch } from "../../shell/branch/branch-context";
import { useBranchSelection } from "../../shell/branch/use-branch-selection";
import { ExpensePanelForm } from "./expense-panel";
import {
  expenseCategoriesQueryOptions,
  expenseTableQueryOptions,
} from "./expense-queries";
import type { ExpenseSearch } from "./expense-search";
import { ExpenseCategoriesEditor } from "./categories-page";
import { ExpenseMonthTotals } from "./expense-month-totals";
import { PendingExpenses } from "./pending-expenses";
import { expenseMonthQueryOptions } from "./repeated-expense-queries";

const columns = createColumnHelper<AdminExpenseDto>();

const isVoided = (expense: AdminExpenseDto) => expense.voidedAt !== null;

// Finding 104: an eliminated Expense is listed muted, with who and when;
// FIX-091 lists it only under the month's «Ver gastos eliminados».
const voidedLine = (expense: AdminExpenseDto) =>
  [
    expense.voidedByName === null || expense.voidedByName === ""
      ? "Eliminado"
      : `Eliminado por ${expense.voidedByName}`,
    formatDateTime(expense.voidedAt ?? ""),
    ...(expense.voidReason === null ? [] : [expense.voidReason]),
  ].join(" · ");

const detailLines = (expense: AdminExpenseDto) => [
  ...(expense.detail == null
    ? isVoided(expense) || expense.repeatsMonthly
      ? []
      : ["—"]
    : [expense.detail]),
  ...(isVoided(expense) ? [voidedLine(expense)] : []),
];

// FIX-091 (W11 B): date, category and amount, in that order; W11 A puts
// the detail between the category and the amount.
const expenseColumns = (open: (row: AdminExpenseDto) => void) => [
  columns.accessor("incurredOn", {
    header: "Fecha",
    cell: ({ getValue }) => (
      <span className="tipo-compacto-500 tabular">
        {formatListDate(getValue())}
      </span>
    ),
  }),
  columns.accessor("expenseCategoryName", {
    header: "Categoría",
    cell: ({ row, getValue }) =>
      isVoided(row.original) ? (
        <span className="flex flex-wrap items-center gap-1.5">
          {getValue()}
          <StatusPill tone="error">Eliminado</StatusPill>
        </span>
      ) : (
        getValue()
      ),
  }),
  columns.display({
    id: "detail",
    header: "Detalle",
    cell: ({ row }) => (
      <span className="flex flex-col gap-px break-words">
        {detailLines(row.original).map((line) => (
          <span key={line}>{line}</span>
        ))}
        {row.original.repeatsMonthly ? <MonthlyTag /> : null}
      </span>
    ),
  }),
  columns.accessor("amountCentavos", {
    header: "Monto",
    meta: { align: "right" },
    cell: ({ row, getValue }) => (
      <Amount voided={isVoided(row.original)}>{getValue()}</Amount>
    ),
  }),
  // Finding 104: the row says it opens «Editar gasto» (owner, 2026-11-18).
  columns.display({
    id: "edit",
    header: () => <span className="sr-only">Acción</span>,
    cell: ({ row }) =>
      isVoided(row.original) ? null : (
        <TextLink
          aria-label={`Editar el gasto de ${row.original.expenseCategoryName}`}
          onClick={(event) => {
            event.stopPropagation();
            open(row.original);
          }}
        >
          Editar
        </TextLink>
      ),
  }),
];

/** The one that is expected again the months after. */
const MonthlyTag = () => (
  <span className="inline-flex h-6 items-center self-start rounded-[8px] border border-borde-fuerte px-2 tipo-pastilla">
    Cada mes
  </span>
);

function Amount({ voided, children }: { voided: boolean; children: number }) {
  return (
    <span
      className={cn(
        "tipo-titulo-bloque whitespace-nowrap tabular",
        voided && "line-through",
      )}
    >
      {formatBolivianos(children)}
    </span>
  );
}

const expenseCard = (
  expense: AdminExpenseDto,
  open: (row: AdminExpenseDto) => void,
): RowCard => {
  const voided = isVoided(expense);
  const shared = {
    avatar: (
      <IconDisc>
        <Banknote size={20} aria-hidden="true" />
      </IconDisc>
    ),
    lines: [
      [
        formatListDate(expense.incurredOn),
        ...detailLines(expense),
        ...(expense.repeatsMonthly ? ["cada mes"] : []),
      ].join(" · "),
    ],
  };
  return voided
    ? {
        ...shared,
        title: expense.expenseCategoryName,
        tagBelow: true,
        status: () => <StatusPill tone="error">Eliminado</StatusPill>,
        aside: <Amount voided>{expense.amountCentavos}</Amount>,
      }
    : {
        ...shared,
        title: (
          <RowOpener
            label={expense.expenseCategoryName}
            action={`Editar el gasto de ${expense.expenseCategoryName}`}
            onOpen={() => open(expense)}
          />
        ),
        amount: formatBolivianos(expense.amountCentavos),
      };
};

const emptyMessage = (search: ExpenseSearch, month: string) =>
  search.borrados === true
    ? `No hay gastos eliminados en ${formatMonth(month)}.`
    : search.expenseCategoryId === undefined
      ? `No hay gastos en ${formatMonth(month)}.`
      : `No hay gastos de esta categoría en ${formatMonth(month)}.`;

function BranchExpenses({
  branch,
  search,
  onSearchChange,
}: {
  branch: Branch;
  search: ExpenseSearch;
  onSearchChange: SearchChange<ExpenseSearch>;
}) {
  const current = boliviaMonth();
  const month = search.month ?? current;
  const query = useQuery(expenseTableQueryOptions(branch.id, month, search));
  const categories = useQuery(expenseCategoriesQueryOptions());
  useKnownOption(search.expenseCategoryId, categories.data, () =>
    onSearchChange({ expenseCategoryId: undefined, page: 1 }),
  );
  const summary = useQuery(expenseMonthQueryOptions(branch.id, month));
  const pending =
    search.borrados === true
      ? []
      : (summary.data?.pending ?? []).filter(
          (row) =>
            search.expenseCategoryId === undefined ||
            row.expenseCategoryId === search.expenseCategoryId,
        );
  const listed = (query.data?.items.length ?? 0) > 0;
  // The page stays on the month the Expense is in, or goes to it.
  const showMonth = (saved: string) => {
    if (saved !== month) {
      onSearchChange({ month: saved, borrados: undefined, page: 1 });
    }
  };
  const showEliminated = (show: boolean) =>
    onSearchChange({ borrados: show ? true : undefined, page: 1 });

  return (
    <CatalogPage
      title="Gastos"
      subtitle={`Sucursal ${branch.name}`}
      createLabel="Nuevo gasto"
      loadingMessage="Cargando gastos…"
      loadingRows={3}
      what="los gastos"
      emptyMessage={emptyMessage(search, month)}
      panelTitles={{ create: "Nuevo gasto", edit: "Editar gasto" }}
      canOpen={(expense) => !isVoided(expense)}
      panelActions={categoriesAction}
      filter={
        <div className="flex flex-col gap-3 md:gap-5">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <MonthStepper
              inline
              month={month}
              // One ahead: next month's rent can be paid today.
              latest={addMonths(current, 1)}
              onChange={(next) => onSearchChange({ month: next, page: 1 })}
            />
            <ListFilter
              label="Categoría"
              value={search.expenseCategoryId ?? "all"}
              options={[
                { value: "all", label: "Todas" },
                ...(categories.data ?? []).map((category) => ({
                  value: category.id,
                  label: category.name,
                })),
              ]}
              onChange={(value) =>
                onSearchChange({
                  expenseCategoryId: value === "all" ? undefined : value,
                  page: 1,
                })
              }
            />
          </div>
          {search.borrados === true ? (
            <h2 className="tipo-titulo-bloque text-texto">
              Gastos eliminados de {formatMonth(month)}
            </h2>
          ) : null}
        </div>
      }
      above={(act) => (
        <>
          <PendingExpenses
            branch={branch}
            month={month}
            pending={pending}
            onAction={act}
            onSavedOn={showMonth}
          />
          {pending.length > 0 && listed ? (
            <h2 className="tipo-titulo-bloque text-texto">Pagados</h2>
          ) : null}
        </>
      )}
      // Next month, before anything is paid, is only what there is to pay.
      aboveOnly={
        month > current && pending.length > 0 && query.isSuccess && !listed
      }
      aside={
        <ExpenseMonthTotals
          branchId={branch.id}
          month={month}
          showingEliminated={search.borrados === true}
          onShowEliminated={showEliminated}
        />
      }
      search={search}
      onPageChange={(page) => onSearchChange({ page })}
      rangeLabel={(window) => countedRange(window, "gasto", "gastos")}
      query={query}
      columns={expenseColumns}
      card={expenseCard}
      template="120px 140px minmax(0,1fr) 120px 60px"
      renderForm={(expense, done) => (
        <ExpensePanelForm
          branch={branch}
          expense={expense}
          onDone={done}
          onSavedOn={showMonth}
        />
      )}
    />
  );
}

const categoriesAction = [
  {
    label: "Editar categorías",
    icon: Pencil,
    render: () => <ExpenseCategoriesEditor />,
  },
];

// AW13: the selected Branch's recorded costs, each in one Expense Category.
export function ExpensesPage({
  search,
  onSearchChange,
}: {
  search: ExpenseSearch;
  onSearchChange: SearchChange<ExpenseSearch>;
}) {
  const { selectedBranch, status } = useBranchSelection();
  if (selectedBranch === undefined) {
    return (
      <NoBranchPage
        title="Gastos"
        pending={status === "pending"}
        loadingMessage="Cargando gastos…"
        emptyTitle="Sin sucursal"
        emptyMessage="Todavía no hay sucursales activas. Crea una en Sucursales para registrar sus gastos."
      />
    );
  }
  return (
    <BranchExpenses
      key={selectedBranch.id}
      branch={selectedBranch}
      search={search}
      onSearchChange={onSearchChange}
    />
  );
}
