import {
  staffRoleLabel,
  type PayStatementDto,
  type StaffMemberDto,
} from "@pilates/api-contracts";
import { useId, useState } from "react";
import { NeutralNotice } from "../../components/ui/neutral-notice";
import { Button } from "../../components/ui/button";
import { TextLink } from "../../components/ui/text-link";
import { addDays, boliviaToday, formatDayMonth } from "../../lib/bolivia-time";
import { formatBolivianos } from "../../lib/money";
import {
  ApproveStatementDialog,
  type ApprovedNotice,
} from "./approve-statement-dialog";
import type { PayPeriodQuery } from "./pay-period-search";
import { ConceptRows, StatementLines } from "./statement-concepts";
import {
  attendanceHold,
  cardPeriodText,
  isMissingAttendance,
  payPeriodName,
} from "./statement-period";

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
  onApproved: (notice: ApprovedNotice) => void;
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
  const total = formatBolivianos(statement.totalCentavos);
  // AFT-027 (Option A): a class without its Attendance holds the period;
  // one neutral line says which instead of its Bs 0 line and «Aprobar».
  const hold = waits ? null : attendanceHold(statement.lines);
  const lines = statement.lines.filter((line) => !isMissingAttendance(line));
  const count = lines.length;
  const periodText = cardPeriodText(statement.periodStart, statement.periodEnd);
  const payPeriod =
    member?.role === "trainer"
      ? payPeriodName(statement.periodStart, statement.periodEnd)
      : null;

  return (
    <article
      aria-labelledby={headingId}
      // Rosa Emma (RW-sueldos): a Rosa profundo head with her name and the
      // total in Lora over the white card with its lines.
      className="flex flex-col overflow-hidden rounded-tarjeta bg-superficie shadow-tarjeta"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 bg-destacado px-5 py-[18px] text-sobre-destacado md:px-[22px]">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 id={headingId} className="tipo-titulo-seccion">
            {statement.staffMemberName}
          </h2>
          <p className="tipo-compacto">
            {role === undefined ? periodText : `${role} · ${periodText}`}
          </p>
        </div>
        <p className="tipo-cifra-grande whitespace-nowrap">{total}</p>
      </div>
      <div className="flex flex-col gap-3.5 px-5 pt-2 pb-5 md:px-[22px]">
        <ConceptRows
          lines={lines}
          extra={
            payPeriod === null
              ? undefined
              : { label: "Período de pago", value: payPeriod }
          }
        />
        {showLines ? <StatementLines id={linesId} lines={lines} /> : null}
        {count === 0 && waits ? null : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            {count === 0 ? (
              <span />
            ) : (
              <TextLink
                aria-expanded={showLines}
                aria-controls={showLines ? linesId : undefined}
                onClick={() => setShowLines((open) => !open)}
                className="rounded-control"
              >
                {showLines
                  ? "Ocultar las líneas"
                  : count === 1
                    ? "Ver la línea"
                    : `Ver las ${count} líneas`}
              </TextLink>
            )}
            {waits || hold !== null ? null : (
              // FIX-089: one card per member, so no solid button.
              <Button variant="secondary" onClick={() => setConfirming(true)}>
                {`Aprobar ${total}`}
              </Button>
            )}
          </div>
        )}
        {waits ? (
          // Follow-up 337i (Option A): why it waits and from when, once, in
          // one neutral line; no grey button (BKO-007 for her bonus).
          <NeutralNotice icon="clock">
            {`${
              member?.role === "coordinator"
                ? "Su bono espera las renovaciones"
                : `El rango llega hasta el ${formatDayMonth(addDays(statement.periodEnd, -1))}`
            }: se aprueba desde el ${formatDayMonth(statement.approvableOn)}.`}
          </NeutralNotice>
        ) : null}
        {hold === null ? null : (
          <NeutralNotice icon="info">{hold}</NeutralNotice>
        )}
      </div>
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
