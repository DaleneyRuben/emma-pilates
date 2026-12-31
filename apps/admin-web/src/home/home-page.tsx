import { PageHeader } from "../components/page/page-header";
import { useQuery } from "@tanstack/react-query";
import {
  boliviaMonth,
  boliviaToday,
  formatMonth,
  weekStartOf,
} from "../lib/bolivia-time";
import { useAdminRole } from "../session/admin-role";
import { staffProfileQueryOptions } from "../session/staff-profile-query";
import { useBranchSelection } from "../shell/branch/use-branch-selection";
import { cn } from "../lib/cn";
import { weekSessionsQueryOptions } from "../schedule/schedule-queries";
import { BreakEvenCard } from "./home-break-even";
import { ClientsCard, MoneyCard } from "./home-cards";
import { TodayClasses } from "./home-classes";
import { homeGreeting } from "./home-greeting";
import { TodayHero } from "./home-hero";
import { HomeLoading } from "./home-loading";
import { HomeRecommendations } from "./home-recommendations";
import { pendingRows, todaySummary } from "./home-pending";
import { PendingTiles } from "./home-pending-tiles";
import { usePendingCounts } from "./use-pending-counts";

// P01 (Administrator), P01b (Coordinator), P01c (nothing pending), P01d (the
// phone), as RW-inicio draws them: today on the rose card with the money or
// the Clientas beside it, the Administrator's break-even, what waits as tiles, then the classes and the
// month's recommendations.
export function HomePage() {
  const { data: profile } = useQuery(staffProfileQueryOptions());
  const role = useAdminRole();
  const seesMoney =
    role === "administrator" &&
    (profile === undefined || profile.role === "administrator");
  const { selectedBranch, status: branchStatus } = useBranchSelection();
  const { title, day } = homeGreeting(profile?.name ?? "");
  const today = boliviaToday();
  const month = boliviaMonth();
  const { counts, receiptsInApp, loading, failure } = usePendingCounts({
    seesMoney,
    branchId: selectedBranch?.id,
    month,
  });
  const rows = pendingRows(counts, {
    branchName: selectedBranch?.name,
    monthLabel: formatMonth(month),
  });

  const week = useQuery({
    ...weekSessionsQueryOptions(selectedBranch?.id ?? "", weekStartOf(today)),
    enabled: selectedBranch !== undefined,
  });
  const classes =
    week.data === undefined ? undefined : todaySummary(week.data, today);
  const hasClasses = classes !== undefined && classes.classes > 0;
  const summary = seesMoney ? (
    <MoneyCard today={today} pendingPayments={counts.payments} />
  ) : (
    <ClientsCard month={month} />
  );

  return (
    <div className="flex flex-col gap-3 md:gap-3.5">
      <PageHeader
        title={title}
        eyebrow={
          selectedBranch === undefined ? (
            day
          ) : (
            <>
              {day}
              {/* On the phone the selector over it names the Branch. */}
              <span className="max-md:hidden">{` · Sucursal ${selectedBranch.name}`}</span>
            </>
          )
        }
      />
      {loading || branchStatus === "pending" ? (
        <HomeLoading />
      ) : (
        <>
          {selectedBranch === undefined ? (
            <div className="grid md:max-w-[420px]">{summary}</div>
          ) : (
            <div className="grid gap-3 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] md:gap-5">
              <TodayHero
                branchName={selectedBranch.name}
                day={classes}
                failed={week.isError}
              />
              {summary}
            </div>
          )}
          {seesMoney ? <BreakEvenCard month={month} /> : null}
          <PendingTiles
            rows={rows}
            receiptsInApp={receiptsInApp}
            failure={failure}
          />
          <div
            className={cn(
              "grid items-start gap-3 md:gap-5",
              hasClasses && "md:grid-cols-2",
            )}
          >
            {hasClasses ? <TodayClasses classes={classes.sessions} /> : null}
            <HomeRecommendations month={month} readOnly={!seesMoney} />
          </div>
        </>
      )}
    </div>
  );
}
