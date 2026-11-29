import type { StaffPayRowDto } from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
  LoadingNotice,
  QueryFailure,
} from "../../../components/page/query-failure";
import { EmptyState } from "../../../components/ui/empty-state";
import { StatTile, StatTiles } from "../../../components/ui/stat-tile";
import { formatBolivianos } from "../../../lib/money";
import type { DoneNoticeText } from "../pay-done-notice";
import { payrollStaffQueryOptions } from "../payroll-queries";
import { PayStaffPanel } from "./pay-staff-panel";
import { laterNote, peopleCount } from "./staff-pay-format";
import { staffPayQueryOptions } from "./staff-pay-queries";
import { StaffPayTable } from "./staff-pay-table";

/**
 * Owner, 2026-11-28 (RW-sueldos-personal): Sueldos › Personal for one
 * month, its three totals over one row per person. «Pagar» opens the same
 * panel for every Role (RW-sueldos-personal-nutricionista).
 */
export function StaffPayView({
  month,
  label,
  onPaid,
}: {
  month: string;
  /** «Noviembre de 2026». */
  label: string;
  onPaid: (notice: DoneNoticeText) => void;
}) {
  const query = useQuery(staffPayQueryOptions(month));
  const staff = useQuery(payrollStaffQueryOptions());
  const [paying, setPaying] = useState<StaffPayRowDto | null>(null);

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
    return <LoadingNotice>Cargando los sueldos…</LoadingNotice>;
  }
  const pay = query.data;
  return (
    <>
      <StatTiles className="md:grid-cols-3 md:grid-flow-row">
        <StatTile
          label="Por pagar"
          figure={formatBolivianos(pay.toPay.totalCentavos)}
          line={peopleCount(pay.toPay.count)}
        />
        <StatTile
          label="Ya pagado"
          figure={formatBolivianos(pay.paid.totalCentavos)}
          line={peopleCount(pay.paid.count)}
        />
        <StatTile
          label="Se paga más adelante"
          figure={formatBolivianos(pay.later.totalCentavos)}
          line={laterNote(pay.rows.filter((row) => row.standing === "later"))}
        />
      </StatTiles>
      {pay.rows.length === 0 ? (
        <EmptyState>{`${label}: nadie tiene un sueldo por pagar ni pagado.`}</EmptyState>
      ) : (
        <StaffPayTable rows={pay.rows} staff={staff.data} onPay={setPaying} />
      )}
      <PayStaffPanel
        row={paying}
        staff={staff.data}
        onClose={() => setPaying(null)}
        onPaid={(notice) => {
          setPaying(null);
          onPaid(notice);
        }}
      />
    </>
  );
}
