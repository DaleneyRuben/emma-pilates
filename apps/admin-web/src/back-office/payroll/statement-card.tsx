import { Facts } from "../../components/ui/facts";
import {
  staffRoleLabel,
  type PayStatementDto,
  type StaffMemberDto,
} from "@pilates/api-contracts";
import { useId, useState } from "react";
import { ClientPhoto } from "../../components/client-photo";
import { NeutralNotice } from "../../components/ui/neutral-notice";
import { Button } from "../../components/ui/button";
import { TextLink } from "../../components/ui/text-link";
import { addDays, boliviaToday, formatDayMonth } from "../../lib/bolivia-time";
import { formatBolivianos } from "../../lib/money";
import { ApproveStatementDialog } from "./approve-statement-dialog";
import type { PayPeriodQuery } from "./pay-period-search";
import { ConceptRows, StatementLines } from "./statement-concepts";
import {
  attendanceHold,
  cardPeriodText,
  holdsPeriod,
  payPeriodName,
} from "./statement-period";

// The chosen range ends before a period it only touches does (3-A6-05).
const rangeEnd = (period: PayPeriodQuery, { periodEnd }: PayStatementDto) =>
  addDays(
    "until" in period && period.until < periodEnd ? period.until : periodEnd,
    -1,
  );

// FIX-084 (Sueldos B): one card per person still to approve, with her total,
// what it pays, every line on demand, and one «Aprobar Bs X». Until it can
// be approved a neutral line says why and the date it opens.
export function StatementCard({
  statement,
  period,
  member,
  onApproved,
  today = boliviaToday(),
}: {
  statement: PayStatementDto;
  period: PayPeriodQuery;
  /** Her staff record, for her Role; left out while unknown. */
  member?: Pick<StaffMemberDto, "role" | "gender">;
  onApproved: (notice: string) => void;
  today?: string;
}) {
  const headingId = useId();
  const linesId = useId();
  const [confirming, setConfirming] = useState(false);
  const [showLines, setShowLines] = useState(false);
  const waits = statement.approvableOn > today;
  const role =
    member === undefined
      ? undefined
      : staffRoleLabel(member.role, member.gender);
  // Without the staff list, only a base tells hers apart (3-A6-05).
  const coordinates =
    member === undefined
      ? statement.lines.some((line) => line.kind === "base")
      : member.role === "coordinator";
  const total = formatBolivianos(statement.totalCentavos);
  // AFT-027 (Option A): a class without its Attendance holds the period;
  // one neutral line says which instead of its Bs 0 line and «Aprobar».
  const hold = waits ? null : attendanceHold(statement.lines);
  const lines = statement.lines.filter((line) => !holdsPeriod(line));
  const count = lines.length;
  const periodText = cardPeriodText(statement.periodStart, statement.periodEnd);
  const payPeriod =
    member?.role === "trainer"
      ? payPeriodName(statement.periodStart, statement.periodEnd)
      : null;

  return (
    <article
      aria-labelledby={headingId}
      className="flex min-w-0 flex-col gap-2.5 rounded-tarjeta border border-borde bg-superficie p-4 text-texto"
    >
      <div className="flex items-start gap-3">
        <ClientPhoto name={statement.staffMemberName} photo={null} size={40} />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h2 id={headingId} className="tipo-titulo-fila">
            {statement.staffMemberName}
          </h2>
          <p className="tipo-secundario">
            <Facts>
              {role === undefined ? periodText : `${role} · ${periodText}`}
            </Facts>
          </p>
        </div>
        <p className="tipo-titulo-seccion whitespace-nowrap tabular">{total}</p>
      </div>
      <div className="flex flex-col md:gap-2.5">
        <ConceptRows
          lines={lines}
          extra={
            payPeriod === null
              ? undefined
              : { label: "Período de pago", value: payPeriod }
          }
        />
        {showLines ? <StatementLines id={linesId} lines={lines} /> : null}
      </div>
      {count === 0 ? null : (
        <TextLink
          aria-expanded={showLines}
          aria-controls={showLines ? linesId : undefined}
          onClick={() => setShowLines((open) => !open)}
          className="self-start"
        >
          {showLines
            ? "Ocultar las líneas"
            : count === 1
              ? "Ver la línea"
              : `Ver las ${count} líneas`}
        </TextLink>
      )}
      {waits || hold !== null ? null : (
        <Button
          className="w-full min-[700px]:max-md:w-auto min-[700px]:max-md:self-start"
          onClick={() => setConfirming(true)}
        >
          {`Aprobar ${total}`}
        </Button>
      )}
      {waits ? (
        // Follow-up 337i (Option A): why it waits and from when, once, in
        // one neutral line; no grey button (BKO-007 for her bonus).
        <NeutralNotice icon="clock">
          {`${
            coordinates
              ? "Su bono espera las renovaciones"
              : `El rango llega hasta el ${formatDayMonth(rangeEnd(period, statement))}`
          }: se aprueba desde el ${formatDayMonth(statement.approvableOn)}.`}
        </NeutralNotice>
      ) : null}
      {hold === null ? null : (
        <NeutralNotice icon="clock">{hold}</NeutralNotice>
      )}
      <ApproveStatementDialog
        statement={statement}
        period={period}
        open={confirming}
        onOpenChange={setConfirming}
        onApproved={onApproved}
      />
    </article>
  );
}
