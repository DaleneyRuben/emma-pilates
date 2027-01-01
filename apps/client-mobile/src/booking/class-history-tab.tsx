import { getListClassHistoryQueryKey, useListClassHistory } from "@pilates/api-contracts";
import {
  ClassHistoryList,
  EmptyState,
  illustrations,
  QueryFailure,
  useConnectionLost,
  useLoadFailed,
  usePullToRefresh,
  useRefetchOnFocus,
} from "@pilates/mobile-core";

import { useClientFetcher } from "../client-fetcher";
import { useRetryCachedHome } from "../home/retry-cached-home";
import { HistoryLoading, RecentHistoryLoading } from "./booking-loading";
import { RecentClassHistory } from "./recent-class-history";

const historyParams = { includeAbsences: true };

/**
 * Mis reservas' «Historial» tab (walkthrough n.º 8): the old 07 screen, as a
 * tab. With `onSeeAll` it is 05T's column instead: her last classes and the
 * way to the whole list.
 */
export function ClassHistoryTab({ onSeeAll }: { onSeeAll?: () => void } = {}) {
  const fetcher = useClientFetcher();
  // Item 11: her no-shows too, each marked, so she sees where every class went.
  const history = useListClassHistory(historyParams, {
    fetcher,
    query: { refetchOnMount: "always" },
  });
  const queryKeys = [getListClassHistoryQueryKey(historyParams)];
  useRefetchOnFocus(queryKeys);
  const refreshControl = usePullToRefresh(queryKeys);
  const connectionLost = useConnectionLost();
  const loadFailed = useLoadFailed(history);
  useRetryCachedHome(connectionLost && !loadFailed, queryKeys);

  if (history.isPending && !loadFailed)
    return onSeeAll === undefined ? <HistoryLoading /> : <RecentHistoryLoading />;
  if (loadFailed || history.data?.status !== 200) {
    return (
      <QueryFailure
        label="No pudimos cargar tu historial."
        onRetry={() => void history.refetch()}
      />
    );
  }
  const entries = history.data.data;
  if (entries.length === 0) {
    // Audit (C05h): the board's drawing, not a small icon.
    return (
      <EmptyState
        illustration={illustrations.empty}
        title="Todavía no tomaste clases"
        variant="plain"
      />
    );
  }
  if (onSeeAll !== undefined) return <RecentClassHistory entries={entries} onSeeAll={onSeeAll} />;
  return (
    <ClassHistoryList entries={entries} lead="Has asistido a" refreshControl={refreshControl} />
  );
}
