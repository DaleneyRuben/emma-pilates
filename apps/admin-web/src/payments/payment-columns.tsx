import type { AdminPaymentDto } from "@pilates/api-contracts";
import { createColumnHelper } from "@tanstack/react-table";
import { ClientPhoto } from "../components/client-photo";
import { formatBolivianos } from "../lib/money";
import { PaymentRowMenu } from "./payment-row-menu";
import { PaymentStatePill } from "./payment-state-pill";
import { PaymentName } from "./payment-name";
import { canOpenPayment, dateOf, invoiceLabel, saleLine } from "./payment-text";

const columns = createColumnHelper<AdminPaymentDto>();

/** RW-pagos-todos: the history's columns, 24 px apart. */
export const paymentTemplate =
  "minmax(0,1.5fr) minmax(0,1.4fr) 110px 150px 120px 110px 44px";

// FIX-091 (W4 B): a clean table with the row's secondary actions (review,
// invoice, «Anular venta») behind «⋯».
export const paymentColumns = (open: (row: AdminPaymentDto) => void) => [
  columns.accessor("clientName", {
    header: "Clienta",
    cell: ({ row: { original } }) => (
      <span className="flex items-center gap-2.5">
        <ClientPhoto
          name={original.clientName}
          photo={original.clientPhoto}
          size={40}
        />
        <PaymentName
          payment={original}
          onOpen={canOpenPayment(original) ? () => open(original) : undefined}
        />
      </span>
    ),
  }),
  columns.accessor(saleLine, { id: "plan", header: "Plan" }),
  // The amount paid (ADR-0082); Credit is retired (PAY-005).
  columns.accessor("amountDueCentavos", {
    header: "Monto",
    meta: { align: "right" },
    cell: ({ getValue }) => (
      <span className="tipo-titulo-bloque whitespace-nowrap tabular">
        {formatBolivianos(getValue())}
      </span>
    ),
  }),
  columns.accessor(dateOf, {
    id: "fecha",
    header: "Fecha",
    cell: ({ getValue }) => (
      <span className="whitespace-nowrap tabular">{getValue()}</span>
    ),
  }),
  columns.accessor("state", {
    header: "Estado",
    cell: ({ row }) => (
      <span className="flex flex-col items-start gap-1">
        {/* RW-pagos-menu: on the row whose «⋯» is open, the word alone. */}
        <span className="contents group-has-[[aria-haspopup=menu][data-state=open]]/fila:[&>span]:border-transparent group-has-[[aria-haspopup=menu][data-state=open]]/fila:[&>span]:bg-transparent group-has-[[aria-haspopup=menu][data-state=open]]/fila:[&>span]:px-0 group-has-[[aria-haspopup=menu][data-state=open]]/fila:[&>span]:text-sobre-primario">
          <PaymentStatePill state={row.original.state} />
        </span>
        {row.original.voidReason ? (
          <span className="tipo-secundario break-words">
            {row.original.voidReason}
          </span>
        ) : null}
      </span>
    ),
  }),
  columns.accessor(invoiceLabel, { id: "invoice", header: "Factura" }),
  columns.display({
    id: "acciones",
    header: "",
    cell: ({ row }) => (
      <PaymentRowMenu
        payment={row.original}
        onOpen={() => open(row.original)}
      />
    ),
  }),
];
