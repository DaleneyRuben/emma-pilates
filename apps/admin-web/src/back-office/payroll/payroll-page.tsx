import { formatListDate } from "@pilates/api-contracts";
import type { AdminSalaryPaymentDto } from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import { createColumnHelper } from "@tanstack/react-table";
import { CatalogPage, RowOpener } from "../../catalog/catalog-page";
import type { SearchChange } from "../../catalog/catalog-search";
import { ListFilter } from "../../components/table/list-filter";
import { pageRangeLabel } from "../../components/table/pagination";
import { useKnownOption } from "../../components/table/use-known-option";
import { User } from "../../components/ui/icons";
import { ClientPhoto } from "../../components/client-photo";
import type { RowCard } from "../../components/table/list-row";
import { ReceiptLink } from "./receipt-link";
import { formatBolivianos } from "../../lib/money";
import { staffOptionLabel } from "./payroll-format";
import {
  payrollStaffQueryOptions,
  payrollTableQueryOptions,
} from "./payroll-queries";
import type { PayrollSearch } from "./payroll-search";
import { SalaryPaymentPanelForm } from "./salary-payment-panel";

const columns = createColumnHelper<AdminSalaryPaymentDto>();

const nameOpener = (
  payment: AdminSalaryPaymentDto,
  open: (row: AdminSalaryPaymentDto) => void,
) => <RowOpener label={payment.staffMemberName} onOpen={() => open(payment)} />;

const receiptOf = (
  payment: AdminSalaryPaymentDto,
  open: (row: AdminSalaryPaymentDto) => void,
) => (
  <ReceiptLink
    url={payment.receiptUrl}
    name={payment.staffMemberName}
    onAttach={() => open(payment)}
  />
);

const payrollColumns = (open: (row: AdminSalaryPaymentDto) => void) => [
  columns.accessor("staffMemberName", {
    header: "Persona",
    cell: ({ row, getValue }) => (
      <span className="flex items-center gap-2.5">
        <ClientPhoto name={getValue()} photo={null} size={40} />
        {nameOpener(row.original, open)}
      </span>
    ),
  }),
  columns.accessor("amountCentavos", {
    header: "Monto",
    meta: { align: "right" },
    cell: ({ getValue }) => (
      <span className="tipo-titulo-bloque whitespace-nowrap tabular">
        {formatBolivianos(getValue())}
      </span>
    ),
  }),
  columns.accessor("paidOn", {
    header: "Fecha",
    cell: ({ getValue }) => (
      <span className="tabular">{formatListDate(getValue())}</span>
    ),
  }),
  columns.display({
    id: "receipt",
    header: "Comprobante",
    meta: { align: "right" },
    cell: ({ row }) => receiptOf(row.original, open),
  }),
];

const payrollCard = (
  payment: AdminSalaryPaymentDto,
  open: (row: AdminSalaryPaymentDto) => void,
): RowCard => ({
  avatar: <ClientPhoto name={payment.staffMemberName} photo={null} size={40} />,
  title: nameOpener(payment, open),
  lines: [formatListDate(payment.paidOn)],
  amount: formatBolivianos(payment.amountCentavos),
  aside: receiptOf(payment, open),
  chevron: false,
});

// AW11: every Salary Payment of the studio. A payment covers all of a Staff
// Member's work, so payroll is never split by Branch (back-office/CONTEXT.md).
export function PayrollPage({
  search,
  onSearchChange,
}: {
  search: PayrollSearch;
  onSearchChange: SearchChange<PayrollSearch>;
}) {
  const query = useQuery(payrollTableQueryOptions(search));
  const staff = useQuery(payrollStaffQueryOptions());
  useKnownOption(search.staffMemberId, staff.data, () =>
    onSearchChange({ staffMemberId: undefined, page: 1 }),
  );

  return (
    <CatalogPage
      title="Sueldos"
      subtitle="Todo el estudio"
      createLabel="Registrar pago"
      loadingMessage="Cargando pagos…"
      what="la nómina"
      emptyMessage={
        search.staffMemberId === undefined
          ? "Todavía no hay pagos registrados."
          : "No hay pagos registrados para esta persona."
      }
      panelTitles={{ create: "Registrar pago", edit: "Editar pago" }}
      filter={
        <ListFilter
          label="Persona"
          icon={User}
          value={search.staffMemberId ?? "all"}
          options={[
            { value: "all", label: "Todos" },
            ...(staff.data ?? []).map((member) => ({
              value: member.id,
              label: staffOptionLabel(member),
            })),
          ]}
          onChange={(value) =>
            onSearchChange({
              staffMemberId: value === "all" ? undefined : value,
              page: 1,
            })
          }
        />
      }
      search={search}
      onPageChange={(page) => onSearchChange({ page })}
      rangeLabel={(window) =>
        window.totalItems === 0
          ? pageRangeLabel(window)
          : `${pageRangeLabel(window)} ${window.totalItems === 1 ? "pago" : "pagos"}`
      }
      query={query}
      columns={payrollColumns}
      card={payrollCard}
      template="minmax(0,1.5fr) 140px 140px 140px"
      renderForm={(payment, done) => (
        <SalaryPaymentPanelForm payment={payment} onDone={done} />
      )}
    />
  );
}
