import type { StaffMemberDto, StaffPayRowDto } from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { LoadingTiles } from "../../../components/page/loading-tiles";
import { QueryFailure } from "../../../components/page/query-failure";
import { tightViewportQuery } from "../../../catalog/catalog-page";
import { DetailColumn } from "../../../components/panel/detail-column";
import { SidePanel } from "../../../components/panel/side-panel";
import { useColumnFocus } from "../../../components/panel/use-column-focus";
import { useMovableContent } from "../../../components/panel/use-movable-content";
import { cn } from "../../../lib/cn";
import { useMediaQuery } from "../../../shell/use-media-query";
import { EmptyState } from "../../../components/ui/empty-state";
import { StatTile, StatTiles } from "../../../components/ui/stat-tile";
import { formatBolivianos } from "../../../lib/money";
import { payrollStaffQueryOptions } from "../payroll-queries";
import { PayStaffForm } from "./pay-staff-form";
import {
  laterNote,
  paidNote,
  panelLine,
  peopleCount,
  peopleIn,
} from "./staff-pay-format";
import { staffPayQueryOptions } from "./staff-pay-queries";
import { StaffPayTable } from "./staff-pay-table";
import { WithoutAmountNotice } from "./without-amount-notice";

/**
 * Owner, 2026-11-28 (RW-sueldos-personal): Sueldos › Personal for one
 * month, its three totals over one row per payment. «Pagar» opens the same
 * form for every Role, beside the list (RW-sueldos-personal-nutricionista).
 */
export function StaffPayView({
  month,
  label,
  onPaid,
}: {
  month: string;
  /** «Noviembre de 2026». */
  label: string;
  onPaid: (notice: string) => void;
}) {
  const staff = useQuery(payrollStaffQueryOptions());
  // 6-17: it stays open, with what was typed, while another month is read.
  const [open, setOpen] = useState<{
    row: StaffPayRowDto;
    month: string;
  } | null>(null);
  const paying = open?.row ?? null;
  // 2-148: what she is owed can change meanwhile; the open row follows it.
  const { data: pay } = useQuery(staffPayQueryOptions(open?.month ?? month));
  const fresh = pay?.rows.find(
    (row) =>
      row.statement.id === paying?.statement.id &&
      row.standing === paying.standing,
  );
  if (open !== null && fresh !== undefined && fresh !== paying) {
    setOpen({ ...open, row: fresh });
  }
  // Beside the list where both fit; over it, or a screen, elsewhere.
  const roomy = !useMediaQuery(tightViewportQuery);
  const column = roomy ? paying : null;
  useColumnFocus(column?.statement.id);

  const close = () => setOpen(null);
  const { kept, slot } = useMovableContent(
    paying === null ? null : (
      <PayStaffForm
        row={paying}
        onPaid={(notice) => {
          close();
          onPaid(notice);
        }}
      />
    ),
    paying?.statement.id ?? "",
    roomy,
  );
  const title = (row: StaffPayRowDto) =>
    `Pagar a ${row.statement.staffMemberName}`;
  const listing = (
    <StaffPayMonth
      month={month}
      label={label}
      staff={staff.data}
      payingId={column?.statement.id}
      onPay={(row) => setOpen({ row, month })}
    />
  );
  return (
    <>
      {column === null ? (
        listing
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)_440px] items-start gap-5">
          <div className="flex min-w-0 flex-col gap-5">{listing}</div>
          <DetailColumn
            key={column.statement.id}
            title={title(column)}
            head={{ line: panelLine(column, staff.data) }}
            onClose={close}
          >
            {slot}
          </DetailColumn>
        </div>
      )}
      <SidePanel
        open={paying !== null && column === null}
        onOpenChange={(open) => {
          if (!open) close();
        }}
        title={paying === null ? "" : title(paying)}
        description={
          paying === null ? undefined : panelLine(paying, staff.data)
        }
      >
        {slot}
      </SidePanel>
      {kept}
    </>
  );
}

/** One month's three totals over its rows, or why they are not there. */
function StaffPayMonth({
  month,
  label,
  staff,
  payingId,
  onPay,
}: {
  month: string;
  label: string;
  staff: StaffMemberDto[] | undefined;
  payingId: string | undefined;
  onPay: (row: StaffPayRowDto) => void;
}) {
  const query = useQuery(staffPayQueryOptions(month));

  if (query.isError) {
    return (
      <QueryFailure
        error={query.error}
        what="los sueldos"
        onRetry={() => void query.refetch()}
      />
    );
  }
  if (query.data === undefined) {
    return (
      <LoadingTiles count={3} rows={5} stacked>
        Cargando los sueldos…
      </LoadingTiles>
    );
  }
  const pay = query.data;
  const standing = (which: StaffPayRowDto["standing"]) =>
    pay.rows.filter((row) => row.standing === which);
  // Three zeros say nothing: an empty month is only its message.
  const missing = <WithoutAmountNotice people={pay.withoutAmount} />;
  return pay.rows.length === 0 ? (
    <>
      {missing}
      <EmptyState
        title={`${label}: nadie tiene un sueldo por pagar ni pagado.`}
      />
    </>
  ) : (
    <>
      <StatTiles
        className={cn(
          "grid-cols-1 gap-2 md:grid-flow-row md:grid-cols-3",
          // Beside «Pagar» three figures need the full desk (3-A12-01).
          payingId !== undefined &&
            "max-[1439px]:md:grid-cols-1 max-[1439px]:md:gap-y-4",
        )}
      >
        <StatTile
          bigLabel
          label="Por pagar"
          figure={formatBolivianos(pay.toPay.totalCentavos)}
          // AFT-027: the API counts payments; the cards count people.
          line={peopleCount(peopleIn(standing("to_pay")))}
        />
        <StatTile
          bigLabel
          label="Ya pagado"
          figure={formatBolivianos(pay.paid.totalCentavos)}
          line={paidNote(standing("paid"))}
        />
        <StatTile
          bigLabel
          label="Se paga más adelante"
          figure={formatBolivianos(pay.later.totalCentavos)}
          line={laterNote(standing("later"))}
        />
      </StatTiles>
      {missing}
      <StaffPayTable
        rows={pay.rows}
        staff={staff}
        payingId={payingId}
        onPay={onPay}
      />
    </>
  );
}
