import {
  getGetUnreadNotificationCountQueryKey,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  type NotificationDto,
} from "@pilates/api-contracts";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { EmptyState } from "../ui/empty-state";
import { FootScrollView } from "../ui/foot-scroll";
import { NoticeRow } from "../ui/notice-row";
import { illustrations } from "../ui/illustrations";
import { QueryFailure } from "../ui/query-failure";
import { Screen } from "../ui/screen";
import { ScreenTopBar } from "../ui/screen-top-bar";
import { SectionTitle } from "../ui/section-title";
import { SmallButton } from "../ui/small-button";
import { TabletColumn } from "../ui/tablet-layout";
import { spacing } from "../ui/tokens";
import { NotificationGroup, type NotificationActionFor } from "./notification-row";
import { NotificationsLoading } from "./notifications-loading";
import { usePushNotifications } from "./push-notifications";
import { notificationPagesKey, useNotificationPages } from "./use-notification-pages";
import { useNotificationRemoval } from "./use-notification-removal";
import { usePullToRefresh } from "../query/pull-to-refresh";
import { useRefetchOnFocus } from "../query/refetch-on-focus";

export {
  readableNotificationMessage,
  type NotificationAction,
  type NotificationActionFor,
} from "./notification-row";

export type NotificationsScreenProps = {
  /** C2 C: a notice's direct action, which only the app knows how to open. */
  actionFor?: NotificationActionFor;
  fetcher: typeof globalThis.fetch;
  now?: () => Date;
  /** The screen it returns to, beside the back disc (rule 1). */
  backLabel?: string;
  onBack: () => void;
  onOpen?: (notification: NotificationDto) => void;
};

// ADR-0067: once permission is denied the app never asks again; the inbox
// offers a deliberate way to the system settings instead.
function DeniedNotice() {
  const { permissionStatus, openSettings } = usePushNotifications();

  if (permissionStatus !== "denied") {
    return null;
  }

  return (
    // C19b, C19h: the kit aviso with the bell, «Abrir Ajustes» inside it.
    // CLI-075: in the title's column, with the list empty too.
    <TabletColumn width={640}>
      <NoticeRow
        action={{ label: "Abrir Ajustes", onPress: openSettings }}
        icon="bell"
        message="Las notificaciones están desactivadas."
        testID="notifications-denied-notice"
      />
    </TabletColumn>
  );
}

/**
 * The Client inbox (C19, Rosa Emma): «Nuevas · N» and «Anteriores» in Lora
 * over white cards, each notice with its topic icon and, where the app gives
 * one, a direct action.
 */
export function NotificationsScreen({
  actionFor,
  fetcher,
  now = () => new Date(),
  backLabel,
  onBack,
  onOpen,
}: NotificationsScreenProps) {
  const queryClient = useQueryClient();
  const notifications = useNotificationPages(fetcher);
  const queryKeys = [notificationPagesKey, getGetUnreadNotificationCountQueryKey()];
  const invalidate = () =>
    Promise.all(queryKeys.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
  useRefetchOnFocus(queryKeys);
  const refreshControl = usePullToRefresh(queryKeys);
  const markAllRead = useMarkAllNotificationsRead({
    fetcher,
    mutation: { onSuccess: () => void invalidate() },
  });
  const markAllFailed =
    markAllRead.isError || (markAllRead.data !== undefined && markAllRead.data.status >= 400);
  const markRead = useMarkNotificationRead({
    fetcher,
    mutation: { onSuccess: () => void invalidate() },
  });
  const removal = useNotificationRemoval({ fetcher, onChanged: () => void invalidate() });
  const items = notifications.items.filter((item) => !removal.isRemoved(item.id));
  const unread = items.filter((item) => !item.readAt);
  // With nothing left unread the failure is over: it must not return with the next notice.
  const failureOver = markAllFailed && !notifications.isPending && unread.length === 0;
  const { reset: forgetFailure } = markAllRead;
  useEffect(() => {
    if (failureOver) forgetFailure();
  }, [failureOver, forgetFailure]);

  const header = (action?: ReactNode) => (
    <ScreenTopBar
      action={action}
      // 19T: on a tablet «Marcar leídas» sits at the end of the title's line.
      actionBesideTitle
      backLabel={backLabel}
      fullBleed
      onBack={onBack}
      tabletWidth={640}
      title="Notificaciones"
    />
  );

  if (notifications.isPending) {
    return (
      <Screen style={styles.screen}>
        {header()}
        <NotificationsLoading />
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

  const earlier = items.filter((item) => Boolean(item.readAt));
  const currentTime = now();

  const read = (notification: NotificationDto) => {
    if (!notification.readAt) {
      markRead.mutate({ notificationId: notification.id });
    }
  };
  const open = (notification: NotificationDto) => {
    read(notification);
    onOpen?.(notification);
  };
  const section = (title: string, sectionItems: readonly NotificationDto[]) => (
    <View>
      <SectionTitle>{title}</SectionTitle>
      <NotificationGroup
        actionFor={actionFor}
        items={sectionItems}
        now={currentTime}
        onAction={read}
        onOpen={open}
        onRemove={(notification) => removal.remove(notification.id)}
      />
    </View>
  );

  if (items.length === 0) {
    return (
      <Screen style={styles.screen}>
        {header()}
        <DeniedNotice />
        {/* C19b, C19g, 19Tb: the drawing and one sentence; the header goes back. */}
        <EmptyState
          icon="bell"
          illustration={illustrations.empty}
          title="No tienes notificaciones."
          variant="plain"
        />
        {removal.toast}
      </Screen>
    );
  }

  return (
    <Screen style={styles.screen}>
      {header(
        unread.length > 0 ? (
          <SmallButton
            disabled={markAllRead.isPending}
            icon="check"
            label="Marcar leídas"
            onPress={() => markAllRead.mutate()}
            testID="notifications-mark-read"
          />
        ) : undefined,
      )}
      <FootScrollView
        contentContainerStyle={styles.content}
        onScroll={notifications.onScroll}
        refreshControl={refreshControl}
        testID="notifications-scroll"
      >
        {/* 19T: a centred 640 pt column on a Client tablet page. */}
        <TabletColumn gap={spacing.md} width={640}>
          <DeniedNotice />
          {markAllFailed ? (
            <NoticeRow
              danger
              message="No pudimos marcarlas como leídas."
              testID="mark-all-failed"
            />
          ) : null}
          {unread.length > 0 ? section(`Nuevas · ${unread.length}`, unread) : null}
          {earlier.length > 0 ? section("Anteriores", earlier) : null}
        </TabletColumn>
      </FootScrollView>
      {removal.toast}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.smLg, paddingBottom: spacing.xxl },
  screen: { gap: spacing.md },
});
