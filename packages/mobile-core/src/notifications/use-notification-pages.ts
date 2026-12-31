import {
  getListNotificationsQueryKey,
  listNotifications,
  useGetUnreadNotificationCount,
  type NotificationPageDto,
} from "@pilates/api-contracts";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import type { NativeScrollEvent, NativeSyntheticEvent } from "react-native";

// The most the API gives in one answer.
const params = { limit: 50 };

/** Names every page of the inbox, to refresh them together. */
export const notificationPagesKey = getListNotificationsQueryKey(params);

/**
 * V11-20: the whole inbox, 50 notices at a time. The older ones come as the
 * list nears its end (`onScroll`), and by themselves while the bell counts an
 * unread notice that is not listed yet. An older page that fails leaves the
 * list as it is, and the next scroll asks for it again.
 */
export function useNotificationPages(fetcher: typeof globalThis.fetch) {
  const query = useInfiniteQuery({
    getNextPageParam: (last: NotificationPageDto) => last.nextCursor ?? undefined,
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam, signal }) => {
      const response = await listNotifications(
        { ...params, ...(pageParam === undefined ? {} : { cursor: pageParam }) },
        { signal },
        fetcher,
      );
      if ((response.status as number) !== 200) throw new Error("notifications_unread");
      return response.data;
    },
    queryKey: [...notificationPagesKey, "pages"],
    refetchOnMount: "always",
  });
  const { fetchNextPage, hasNextPage, isFetching, isFetchNextPageError } = query;
  const items = query.data?.pages.flatMap((page) => page.items) ?? [];

  const count = useGetUnreadNotificationCount({ fetcher, query: { enabled: hasNextPage } });
  const unread = count.data?.status === 200 && !count.isFetching ? count.data.data.unread : 0;
  const unreadMissing = unread > items.filter((item) => !item.readAt).length;
  const canLoad = hasNextPage && !isFetching;
  useEffect(() => {
    if (canLoad && unreadMissing && !isFetchNextPageError) void fetchNextPage();
  }, [canLoad, fetchNextPage, isFetchNextPageError, unreadMissing]);

  return {
    failed: query.isError && !isFetchNextPageError,
    isPending: query.isPending,
    items,
    onScroll: ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { contentOffset, contentSize, layoutMeasurement } = nativeEvent;
      const left = contentSize.height - contentOffset.y - layoutMeasurement.height;
      // One screen ahead, so she seldom reaches the end before they come.
      if (canLoad && left < layoutMeasurement.height) void fetchNextPage();
    },
    refetch: query.refetch,
  };
}
