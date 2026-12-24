import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { RefreshCw } from "../../components/ui/icons";
import { useState } from "react";
import {
  LoadingNotice,
  QueryFailure,
} from "../../components/page/query-failure";
import { PageNotice } from "../../components/page/page-notice";
import { PageHeader } from "../../components/page/page-header";
import { Button } from "../../components/ui/button";
import { EmptyState } from "../../components/ui/empty-state";
import { NeutralNotice } from "../../components/ui/neutral-notice";
import { InlineError } from "../../components/ui/inline-error";
import { TextLink } from "../../components/ui/text-link";
import { boliviaToday } from "../../lib/bolivia-time";
import { PayPeriodPicker } from "./pay-period-picker";
import {
  windowOf,
  type PayPeriodQuery,
  type PayStatementsSearch,
} from "./pay-period-search";
import {
  draftPayStatementsRequest,
  payStatementsQueryOptions,
} from "./pay-statement-queries";
import { payrollStaffQueryOptions } from "./payroll-queries";
import { recalculationSummary } from "./recalculation-summary";
import { StatementCard } from "./statement-card";
import { StaffPayView } from "./staff-pay/staff-pay-view";

// Never sent: the query is disabled while a Rango ends before it starts.
const noPeriod: PayPeriodQuery = { month: "" };

// BKO-006: the Administrator drafts a period and approves each statement.
// Approval creates the Salary Payment. A Trainer's own view is «Mis pagos».
// Follow-up 232: Sueldos › Por aprobar holds every statement of the period.
// BKO-009: a Trainer's pay covers a day, a week, a range or a month; the
// Coordinator's (BKO-007) only a month, so the API lists hers on Mes alone.
// Follow-up 274 (finding 105): option A. FIX-084: the owner's Sueldos B, one
// card per person with its own «Aprobar». Owner, 2026-11-28: a month is
// Sueldos › Personal (RW-sueldos-personal); «Otro período» keeps these
// cards for paying a Trainer before her month ends.
export function PayStatementsPage({
  search,
  onSearchChange,
}: {
  search: PayStatementsSearch;
  onSearchChange: (search: PayStatementsSearch) => void;
}) {
  const today = boliviaToday();
  const shown = windowOf(search, today);
  const period = shown.query;
  const queryClient = useQueryClient();
  const [notice, setNotice] = useState<string | null>(null);
  const month = shown.kind === "month";
  const query = useQuery({
    ...payStatementsQueryOptions(period ?? noPeriod),
    enabled: period !== null && !month,
  });
  const draft = useMutation({
    mutationFn: async (asked: PayPeriodQuery) => {
      const options = payStatementsQueryOptions(asked);
      // Read when it is not here yet, or everything would look new.
      const before = await queryClient.ensureQueryData(options);
      await draftPayStatementsRequest(asked);
      await queryClient.invalidateQueries({ queryKey: options.queryKey });
      const after = await queryClient.fetchQuery(options);
      return recalculationSummary(shown.label, before, after);
    },
    onMutate: () => setNotice(null),
  });
  // FIX-084: an approved statement is already in Pagados, never here.
  const statements = query.data?.filter(
    (statement) => statement.state !== "approved",
  );
  const approvedCount = (query.data?.length ?? 0) - (statements?.length ?? 0);
  const staff = useQuery(payrollStaffQueryOptions());
  const memberOf = (staffMemberId: string) =>
    staff.data?.find((one) => one.id === staffMemberId);
  const change = (next: PayStatementsSearch) => {
    draft.reset();
    setNotice(null);
    onSearchChange(next);
  };

  return (
    <div className="flex flex-col gap-3 md:gap-5">
      <PageHeader
        title="Sueldos"
        subtitle="Todo el estudio"
        actions={
          month ? undefined : (
            <Button
              variant="secondary"
              className="max-md:w-full"
              busy={draft.isPending}
              disabled={period === null}
              onClick={() =>
                // On the call, not the hook: changing the period resets the
                // mutation, and a summary of the old period then never shows.
                period &&
                draft.mutate(period, {
                  onSuccess: setNotice,
                })
              }
            >
              <RefreshCw size={16} aria-hidden="true" />
              Volver a calcular
            </Button>
          )
        }
      />
      <PayPeriodPicker search={search} onChange={change} />
      {draft.isError ? (
        <InlineError>No pudimos calcular el período.</InlineError>
      ) : null}
      {notice === null ? null : <PageNotice>{notice}</PageNotice>}
      {month ? (
        <StaffPayView
          month={search.month}
          label={shown.label}
          onPaid={setNotice}
        />
      ) : null}
      {period === null || month ? null : query.isError ? (
        <QueryFailure
          error={query.error}
          what="los pagos"
          onRetry={() => void query.refetch()}
        />
      ) : statements === undefined ? (
        <LoadingNotice rows={3}>Cargando los pagos…</LoadingNotice>
      ) : statements.length === 0 ? (
        // RW-sueldos-periodo-vacio: where the cards would be, in their column.
        <div className="grid grid-cols-1 items-start md:grid-cols-2 md:gap-5">
          {approvedCount === 0 ? (
            <EmptyState title={`${shown.label}: sin pagos calculados.`} />
          ) : (
            <NeutralNotice icon="check" still>
              {`${shown.label}: todos los sueldos están aprobados. Están en `}
              <TextLink asChild inline>
                <Link to="/dinero/sueldos/pagados">Pagados</Link>
              </TextLink>
              .
            </NeutralNotice>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 items-start gap-3 md:grid-cols-2 md:gap-5">
          {statements.map((statement) => (
            <StatementCard
              key={statement.id}
              statement={statement}
              period={period}
              member={memberOf(statement.staffMemberId)}
              today={today}
              onApproved={setNotice}
            />
          ))}
        </div>
      )}
    </div>
  );
}
