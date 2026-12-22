import {
  getGetSalaryPaymentReceiptUrl,
  type StaffMemberDto,
  type StaffPayRowDto,
} from "@pilates/api-contracts";
import { TriangleAlert } from "lucide-react";
import { Check, QrCode } from "../../../components/ui/icons";
import { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../../components/ui/table";
import { Button } from "../../../components/ui/button";
import { cn } from "../../../lib/cn";
import { formatBolivianos } from "../../../lib/money";
import { ReceiptDialog } from "../../../payments/receipt-dialog";
import {
  payoutQrText,
  roleLine,
  rowSummary,
  standingText,
} from "./staff-pay-format";

const pill =
  "inline-flex h-7 items-center gap-1.5 rounded-full px-3 tipo-pastilla whitespace-nowrap";

// RW-sueldos-personal: what waits is solid, what is paid the soft pill with
// a tick, what comes later only a ring.
function Standing({ row }: { row: StaffPayRowDto }) {
  const text = standingText(row);
  if (row.standing === "paid") {
    return (
      <span
        className={cn(
          pill,
          "bg-superficie-hundida text-texto inset-ring-[1.5px] inset-ring-borde-fuerte",
        )}
      >
        <Check size={14} aria-hidden="true" />
        {text}
      </span>
    );
  }
  if (row.standing === "later") {
    return (
      <span
        className={cn(
          pill,
          "text-texto inset-ring-[1.5px] inset-ring-borde-fuerte",
        )}
      >
        {text}
      </span>
    );
  }
  return (
    <span className={cn(pill, "bg-primario text-sobre-primario")}>{text}</span>
  );
}

function PayoutQr({ qr }: { qr: StaffPayRowDto["payoutQr"] }) {
  const Icon =
    qr === "flagged" ? TriangleAlert : qr === "available" ? QrCode : null;
  return (
    <span className="inline-flex items-center gap-2 tipo-titulo-fila whitespace-nowrap text-texto">
      {Icon === null ? null : (
        <Icon size={18} strokeWidth={1.7} aria-hidden="true" />
      )}
      {payoutQrText(qr)}
    </span>
  );
}

function ReceiptAction({ row }: { row: StaffPayRowDto }) {
  const [open, setOpen] = useState(false);
  const paymentId = row.statement.salaryPaymentId;
  const name = row.statement.staffMemberName;
  if (!row.hasReceipt || paymentId === null) {
    return <span className="tipo-secundario text-texto">Sin comprobante</span>;
  }
  return (
    <>
      <Button
        variant="secondary"
        size="sm"
        aria-label={`Ver comprobante de ${name}`}
        onClick={() => setOpen(true)}
      >
        Ver comprobante
      </Button>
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

/**
 * Owner, 2026-11-28 (RW-sueldos-personal): one row per person with what
 * she is owed (AFT-027, RW-sueldos-por-periodo: one per period or
 * Evaluation, named by it), where it stands, her payout QR and «Pagar», greyed while the
 * API would still refuse it (before `approvableOn`).
 */
export function StaffPayTable({
  rows,
  staff,
  onPay,
}: {
  rows: StaffPayRowDto[];
  staff: StaffMemberDto[] | undefined;
  onPay: (row: StaffPayRowDto) => void;
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Persona</TableHead>
          <TableHead>Lo que se le debe</TableHead>
          <TableHead>Estado</TableHead>
          <TableHead>QR de cobro</TableHead>
          <TableHead>
            <span className="sr-only">Acción</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => {
          const name = row.statement.staffMemberName;
          const amount =
            row.standing === "paid"
              ? (row.paidAmountCentavos ?? row.statement.totalCentavos)
              : row.statement.totalCentavos;
          return (
            <TableRow key={row.statement.id}>
              <TableCell data-label="Persona">
                <span className="flex flex-col max-md:items-end">
                  <span className="tipo-titulo-fila">{name}</span>
                  <span className="tipo-secundario">
                    {roleLine(row, staff)}
                  </span>
                </span>
              </TableCell>
              <TableCell data-label="Lo que se le debe">
                <span className="flex flex-col max-md:items-end">
                  <span className="tipo-titulo-fila tabular">
                    {formatBolivianos(amount)}
                  </span>
                  <span className="tipo-secundario">{rowSummary(row)}</span>
                </span>
              </TableCell>
              <TableCell data-label="Estado">
                <Standing row={row} />
              </TableCell>
              <TableCell data-label="QR de cobro">
                <PayoutQr qr={row.payoutQr} />
              </TableCell>
              <TableCell className="text-right max-md:justify-end">
                {row.standing === "paid" ? (
                  <ReceiptAction row={row} />
                ) : (
                  <Button
                    size="sm"
                    // Two rows may be hers (AFT-027): the period tells them apart.
                    aria-label={
                      row.statement.periodLabel === undefined
                        ? `Pagar a ${name}`
                        : `Pagar a ${name} · ${row.statement.periodLabel}`
                    }
                    disabled={row.standing === "later"}
                    onClick={() => onPay(row)}
                  >
                    Pagar
                  </Button>
                )}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
