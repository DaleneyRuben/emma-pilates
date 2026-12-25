import {
  getListSessionAvailabilityQueryKey,
  useListBranches,
  useListClassTypes,
  useListSessionAvailability,
  useGetCurrentClientSubscription,
  useListUpcomingBookings,
} from "@pilates/api-contracts";
import {
  useLoadFailed,
  bookingStrip,
  bookingWindowDays,
  boliviaCivilDate,
  civilDateRange,
  hasStarted,
  upcomingCivilDates,
  usePullToRefresh,
  useRefetchOnFocus,
  useStudioRules,
} from "@pilates/mobile-core";
import { useRetryCachedHome } from "../home/retry-cached-home";
import { useMemo, useState } from "react";

import { useClientFetcher } from "../client-fetcher";
import { bookedDays } from "./booked-days";
import { approvedFreeze, isFrozen } from "./frozen-day";
import { pausedDays, pauseOn } from "./paused-days";

export const allClassTypes = "all";

/** How Inicio opened the list: each press is a new `openedAt`; `day` is where it starts. */
export type BrowseOpening = { day?: string; openedAt?: number };

/**
 * Reservar's state (03): the chosen day, Branch and Class Type, and the
 * classes they show. The phone list and the tablet split (03T) share it.
 */
export function useBrowseSessions(opening?: BrowseOpening) {
  const fetcher = useClientFetcher();
  const upcoming = useListUpcomingBookings({ fetcher });
  const booked = useMemo(
    () => bookedDays(upcoming.data?.status === 200 ? upcoming.data.data : []),
    [upcoming.data],
  );
  const today = boliviaCivilDate(new Date());
  const windowDays = bookingWindowDays(useStudioRules(fetcher));
  const dates = useMemo(() => upcomingCivilDates(today, windowDays), [today, windowDays]);
  const { strip, later } = bookingStrip(dates);
  const [chosenDate, setSelectedDate] = useState(opening?.day ?? today);
  // The tab keeps its state, so a later press moves it to its day.
  const [seenOpening, setSeenOpening] = useState(opening?.openedAt);
  if (opening?.openedAt !== seenOpening) {
    setSeenOpening(opening?.openedAt);
    if (opening?.day !== undefined) setSelectedDate(opening.day);
  }
  const [choosingDate, setChoosingDate] = useState(false);
  // A day chosen before the rules arrived may lie past a shorter window.
  const selectedDate = dates.includes(chosenDate) ? chosenDate : today;
  const pickedLater = later.includes(selectedDate);
  const subscription = useGetCurrentClientSubscription({ fetcher });
  const plan = subscription.data?.status === 200 ? subscription.data.data : undefined;
  const pauses = pausedDays(plan, today);
  /** The pause that holds the chosen day, or null. */
  const pause = pauseOn(selectedDate, pauses);
  /** Mi plan shows her own `freeze` alone, never the days of `otherPauses`. */
  const pauseOnPlan = isFrozen(selectedDate, approvedFreeze(plan, today));
  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(null);
  const [classTypeId, setClassTypeId] = useState(allClassTypes);
  const [choosingBranch, setChoosingBranch] = useState(false);

  const branches = useListBranches({ fetcher });
  const classTypes = useListClassTypes({ fetcher });
  const branchId =
    selectedBranchId ?? (branches.data?.status === 200 ? branches.data.data[0]?.id : undefined);
  const { from, until } = civilDateRange(selectedDate);
  const sessions = useListSessionAvailability(
    { branchId: branchId ?? "", from, until, limit: 100 },
    {
      fetcher,
      query: { enabled: branchId !== undefined, refetchOnMount: "always" },
    },
  );
  const queryKeys = [getListSessionAvailabilityQueryKey()];
  useRefetchOnFocus(queryKeys);
  const refreshControl = usePullToRefresh(queryKeys);

  const branchList = branches.data?.status === 200 ? branches.data.data : [];
  const classTypeList = classTypes.data?.status === 200 ? classTypes.data.data : [];
  const selectedBranch = branchList.find((branch) => branch.id === branchId);
  const now = new Date();
  const visibleSessions =
    sessions.data?.status === 200
      ? sessions.data.data.filter(
          (session) =>
            !hasStarted(session.startsAt, now) &&
            (classTypeId === allClassTypes || session.classTypeId === classTypeId),
        )
      : [];

  // Offline a day never opened waits, paused: it has failed, not loading.
  const branchesFailed = useLoadFailed(branches);
  const sessionsFailed = useLoadFailed(sessions);
  const failed = branchesFailed || (branchId !== undefined && sessionsFailed);
  // The phone may keep its network while the API is down: ask again until it answers.
  useRetryCachedHome((branches.isError || sessions.isError) && !failed, queryKeys);
  const loading = !failed && (branches.isPending || (branchId !== undefined && sessions.isPending));
  return {
    booked,
    branchId,
    branchList,
    choosingBranch,
    choosingDate,
    classTypeId,
    classTypeList,
    dates,
    failed,
    later,
    loading,
    pause,
    pauseOnPlan,
    pauses,
    pickedLater,
    refetch: () => {
      void branches.refetch();
      void sessions.refetch();
    },
    refreshControl,
    selectedBranch,
    selectedDate,
    setChoosingBranch,
    setChoosingDate,
    setClassTypeId,
    setSelectedBranchId,
    setSelectedDate,
    strip,
    today,
    visibleSessions,
    windowDays,
  };
}

export type BrowseState = ReturnType<typeof useBrowseSessions>;
