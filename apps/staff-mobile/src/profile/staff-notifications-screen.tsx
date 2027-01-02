import {
  getGetUnreadNotificationCountQueryKey,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  type NotificationDto,
} from "@pilates/api-contracts";
import {
  EmptyState,
  FootScrollView,
  illustrations,
  LoadingState,
  NoticeRow,
  notificationPagesKey,
  QueryFailure,
  Screen,
  ScreenTopBar,
  SmallButton,
  spacing,
  useMobileIdentity,
  useNotificationPages,
  usePullToRefresh,
  useNotificationRemoval,
  useRefetchOnFocus,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { StyleSheet } from "react-native";

import {
  staffNotificationDestination,
  type StaffNotificationRoute,
} from "../notifications/notification-destinations";
import { groupNotifications } from "../notifications/notification-groups";
import { openNoticeRoute } from "../notifications/open-notice-route";
import { DeniedNotice, NotificationEntries } from "../notifications/notification-entries";
import { splitStaffNotices } from "../notifications/review-notices";
import { ReviewSections } from "../notifications/review-sections";
import { useStaffFetcher } from "../staff-fetcher";
import { bodyScroll } from "../ui/card-pieces";
import { usePreviousScreenLabel } from "../ui/previous-screen-label";
import { useIsTablet } from "../ui/use-is-tablet";
import { useMinuteClock } from "../ui/use-minute-clock";

const queryKeys = [notificationPagesKey, getGetUnreadNotificationCountQueryKey()];

/**
 * S20 for the team (FIX-083, Notificaciones pick A): one list where notices
 * of the same kind collapse into one row, unread marked by a dot only.
 */
export function StaffNotificationsScreen() {
  const navigation = useNavigation<
    Parameters<typeof openNoticeRoute>[0] & {
      goBack: () => void;
      navigate: (...route: StaffNotificationRoute) => void;
    }
  >();
  const backLabel = usePreviousScreenLabel();
  const fetcher = useStaffFetcher();
  const role = useMobileIdentity().session?.role;
  const queryClient = useQueryClient();
  const tablet = useIsTablet();
  // V07-04: an open list stops saying a payment lapses once its hour comes.
  const now = useMinuteClock();
  const notifications = useNotificationPages(fetcher);
  useRefetchOnFocus(queryKeys);
  const refreshControl = usePullToRefresh(queryKeys);
  const invalidate = () =>
    Promise.all(queryKeys.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
  const markAllRead = useMarkAllNotificationsRead({
    fetcher,
    mutation: { onSuccess: () => void invalidate() },
  });
  // The generated fetcher resolves a refusal too.
  const markAllFailed =
    markAllRead.isError || (markAllRead.data !== undefined && markAllRead.data.status >= 400);
  // Dealing with one notice ends the last failure: it must not come back with the next notice.
  const oneChanged = () => {
    markAllRead.reset();
    void invalidate();
  };
  const markRead = useMarkNotificationRead({ fetcher, mutation: { onSuccess: oneChanged } });
  const removal = useNotificationRemoval({ fetcher, onChanged: oneChanged });

  const header = (action?: ReactNode) => (
    <ScreenTopBar
      tabletWidth={560}
      action={action}
      backLabel={backLabel}
      fullBleed
      onBack={() => navigation.goBack()}
      title="Notificaciones"
    />
  );

  if (notifications.isPending) {
    return (
      <Screen style={styles.screen}>
        {header()}
        <LoadingState label="Cargando notificaciones" />
      </Screen>
    );
  }
  if (notifications.failed) {
    return (
      <Screen style={styles.screen}>
        {header()}
        <QueryFailure
          label="No pudimos cargar tus notificaciones."
          onRetry={() => void notifications.refetch()}
        />
      </Screen>
    );
  }

  const items = notifications.items.filter((item) => !removal.isRemoved(item.id));
  if (items.length === 0) {
    // E-F08, E-F08a: the drawing and the title; the header leads back.
    return (
      <Screen style={styles.screen}>
        {header()}
        <FootScrollView contentContainerStyle={bodyScroll.content} style={bodyScroll.scroll}>
          <DeniedNotice />
          <EmptyState
            icon="bell"
            illustration={illustrations.empty}
            title="No tienes notificaciones."
            variant="plain"
          />
        </FootScrollView>
        {removal.toast}
      </Screen>
    );
  }

  const open = (notification: NotificationDto) => {
    if (!notification.readAt) markRead.mutate({ notificationId: notification.id });
    if (role === undefined || role === "client") return;
    const route = staffNotificationDestination(
      role,
      notification.destinationType ?? null,
      notification.destinationId ?? null,
      notification.type,
    );
    if (route !== null) openNoticeRoute(navigation, route);
  };

  const anyUnread = items.some((item) => !item.readAt);
  const remove = (notification: NotificationDto) => removal.remove(notification.id);
  // Walkthrough n.º 12 (E-F07): the Administrator's reviews, not grouped.
  const split =
    role === "administrator"
      ? splitStaffNotices(items, now)
      : { pending: [], decided: [], rest: items };
  return (
    <Screen style={styles.screen}>
      {header(
        anyUnread ? (
          // Board E-F06 (audit E24): the small outline button with its check.
          <SmallButton
            disabled={markAllRead.isPending}
            icon="check"
            label="Marcar todo leído"
            onPress={() => markAllRead.mutate()}
            testID="notifications-mark-all"
          />
        ) : undefined,
      )}
      <FootScrollView
        contentContainerStyle={[bodyScroll.content, tablet && styles.tablet]}
        onScroll={notifications.onScroll}
        refreshControl={refreshControl}
        style={bodyScroll.scroll}
        testID="notifications-scroll"
      >
        <DeniedNotice />
        {markAllFailed && anyUnread ? (
          <NoticeRow danger message="No pudimos marcarlas como leídas." testID="mark-all-failed" />
        ) : null}
        <ReviewSections
          decided={split.decided}
          now={now}
          onOpen={open}
          onRemove={remove}
          pending={split.pending}
        />
        {split.rest.length === 0 ? null : (
          <NotificationEntries
            entries={groupNotifications(split.rest)}
            now={now}
            onOpen={open}
            onRemove={remove}
            onSeeAllComments={
              role === "administrator"
                ? () => navigation.navigate("ProfileTab", { screen: "Comments", initial: false })
                : undefined
            }
          />
        )}
      </FootScrollView>
      {removal.toast}
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { paddingHorizontal: spacing.lg },
  // 560 of rows, over the content's own side padding (E-F07T, E-F33T).
  tablet: { alignSelf: "center", maxWidth: 560 + 2 * spacing.lg, width: "100%" },
});
