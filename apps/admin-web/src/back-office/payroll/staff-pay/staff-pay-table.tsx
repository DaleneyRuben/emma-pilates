import {
  getGetSalaryPaymentReceiptUrl,
  type StaffMemberDto,
  type StaffPayRowDto,
} from "@pilates/api-contracts";
import { createColumnHelper } from "@tanstack/react-table";
import { useState } from "react";
import { tightViewportQuery } from "../../../catalog/catalog-page";
import { ClientPhoto } from "../../../components/client-photo";
import { DataTable } from "../../../components/table/data-table";
import type { RowCard } from "../../../components/table/list-row";
import { Button } from "../../../components/ui/button";
import { StatusPill } from "../../../components/ui/status-pill";
import { TextLink } from "../../../components/ui/text-link";
import { formatBolivianos } from "../../../lib/money";
import { ReceiptDialog } from "../../../payments/receipt-dialog";
import { useMediaQuery } from "../../../shell/use-media-query";
import {
  payoutQrText,
  roleLine,
  rowSummary,
  standingText,
  periodLabelOf,
} from "./staff-pay-format";

const columns = createColumnHelper<StaffPayRowDto>();

const amountOf = (row: StaffPayRowDto) =>
  formatBolivianos(
    row.standing === "paid"
      ? (row.paidAmountCentavos ?? row.statement.totalCentavos)
      : row.statement.totalCentavos,
  );

// Two rows may be hers (AFT-027): the period tells them apart.
const payLabel = ({ statement }: StaffPayRowDto) =>
  statement.periodLabel === undefined
    ? `Pagar a ${statement.staffMemberName}`
    : `Pagar a ${statement.staffMemberName} · ${periodLabelOf({ statement })}`;

const hasReceipt = (row: StaffPayRowDto) =>
  row.hasReceipt && row.statement.salaryPaymentId !== null;

function Person({ name }: { name: string }) {
  return <ClientPhoto name={name} photo={null} size={40} />;
}

/** What waits to be paid is solid; what is paid or comes later, a ring. */
function Standing({ row, plain }: { row: StaffPayRowDto; plain?: boolean }) {
  return (
    <StatusPill
      tone={row.standing === "to_pay" ? "accion" : "neutral"}
      plain={plain}
    >
      {standingText(row)}
    </StatusPill>
  );
}

function ReceiptAction({ row, text }: { row: StaffPayRowDto; text: string }) {
  const [open, setOpen] = useState(false);
  const paymentId = row.statement.salaryPaymentId;
  const name = row.statement.staffMemberName;
  if (paymentId === null) return null;
  return (
    <>
      <TextLink
        aria-label={`Ver comprobante de ${name}`}
        onClick={() => setOpen(true)}
      >
        {text}
      </TextLink>
      <ReceiptDialog
        open={open}
        onOpenChange={setOpen}
        src={getGetSalaryPaymentReceiptUrl(paymentId)}
        alt={`Comprobante de ${name}, ampliado`}
        caption={`Comprobante de ${name}`}
      />
    </>
  );
}

const staffPayColumns = (
  staff: StaffMemberDto[] | undefined,
  onPay: (row: StaffPayRowDto) => void,
) => [
  columns.accessor((row) => row.statement.staffMemberName, {
    id: "person",
    header: "Persona",
    cell: ({ row, getValue }) => (
      <span className="flex items-center gap-2.5">
        <Person name={getValue()} />
        <span className="flex min-w-0 flex-col gap-px">
          <span className="tipo-compacto-500">{getValue()}</span>
          <span className="tipo-secundario">
            {roleLine(row.original, staff)}
          </span>
        </span>
      </span>
    ),
  }),
  columns.accessor(amountOf, {
    id: "owed",
    header: "Lo que se le debe",
    cell: ({ row, getValue }) => (
      <span className="flex flex-col gap-px">
        <span className="tipo-compacto-500 tabular">{getValue()}</span>
        <span className="tipo-secundario">{rowSummary(row.original)}</span>
      </span>
    ),
  }),
  columns.accessor("standing", {
    header: "Estado",
    cell: ({ row }) => <Standing row={row.original} />,
  }),
  columns.accessor("payoutQr", {
    header: "QR de cobro",
    cell: ({ getValue }) => (
      <StatusPill tone={getValue() === "available" ? "neutral" : "error"}>
        {payoutQrText(getValue())}
      </StatusPill>
    ),
  }),
  columns.display({
    id: "action",
    header: () => <span className="sr-only">Acción</span>,
    meta: { align: "right" },
    cell: ({ row: { original: row } }) =>
      row.standing !== "paid" ? (
        <Button
          variant="neutral"
          size="sm"
          aria-label={payLabel(row)}
          // Greyed while the API would still refuse it (`approvableOn`).
          disabled={row.standing === "later"}
          onClick={() => onPay(row)}
        >
          Pagar
        </Button>
      ) : hasReceipt(row) ? (
        <ReceiptAction row={row} text="Ver comprobante" />
      ) : (
        "Sin comprobante"
      ),
  }),
];

const staffPayCard = (
  row: StaffPayRowDto,
  staff: StaffMemberDto[] | undefined,
  onPay: (row: StaffPayRowDto) => void,
): RowCard => {
  const name = row.statement.staffMemberName;
  const paid = row.standing === "paid";
  return {
    avatar: <Person name={name} />,
    title:
      row.standing === "to_pay" ? (
        <button
          type="button"
          aria-label={payLabel(row)}
          onClick={(event) => {
            event.stopPropagation();
            onPay(row);
          }}
          className="rounded-[6px] text-left focus-visible:shadow-foco"
        >
          {name}
        </button>
      ) : (
        name
      ),
    lines: [
      `${roleLine(row, staff)} · ${amountOf(row)} · ${rowSummary(row)}`,
      `QR de cobro: ${payoutQrText(row.payoutQr)}${paid && !hasReceipt(row) ? " · Sin comprobante" : ""}`,
    ],
    tagBelow: true,
    status: (selected) => <Standing row={row} plain={selected} />,
    aside:
      paid && hasReceipt(row) ? (
        <ReceiptAction row={row} text="Ver" />
      ) : undefined,
  };
};

/**
 * Owner, 2026-11-28 (RW-sueldos-personal): one row per person with what
 * she is owed (AFT-027, RW-sueldos-por-periodo: one per period or
 * Evaluation, named by it), where it stands, her payout QR and «Pagar». As
 * rows (the phone, or beside the form) the whole row pays.
 */
export function StaffPayTable({
  rows,
  staff,
  payingId,
  onPay,
}: {
  rows: StaffPayRowDto[];
  staff: StaffMemberDto[] | undefined;
  /** The row whose form is open beside the list. */
  payingId?: string;
  onPay: (row: StaffPayRowDto) => void;
}) {
  const asRows = useMediaQuery(tightViewportQuery) || payingId !== undefined;
  return (
    <DataTable
      columns={staffPayColumns(staff, onPay)}
      rows={rows}
      rowId={(row) => row.statement.id}
      template="minmax(0,1.4fr) minmax(0,1.4fr) 190px 150px 150px"
      asRows={asRows}
      rowsQuery={tightViewportQuery}
      card={(row) => staffPayCard(row, staff, onPay)}
      onRowClick={asRows ? onPay : undefined}
      canClickRow={(row) => row.standing === "to_pay"}
      selectedId={payingId}
    />
  );
}
