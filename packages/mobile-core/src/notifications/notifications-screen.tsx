import {
  getGetUnreadNotificationCountQueryKey,
  getListNotificationsQueryKey,
  useListNotifications,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  type NotificationDto,
} from "@pilates/api-contracts";
import { useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { EmptyState } from "../ui/empty-state";
import { PrimaryButton } from "../ui/primary-button";
import { QueryFailure } from "../ui/query-failure";
import { Screen } from "../ui/screen";
import { ScreenTopBar } from "../ui/screen-top-bar";
import { SectionTitle } from "../ui/section-title";
import { TabletColumn } from "../ui/tablet-layout";
import { TextButton } from "../ui/text-button";
import { Text } from "../ui/text";
import { colors, radii, spacing, surfaces } from "../ui/tokens";
import { NotificationGroup, type NotificationActionFor } from "./notification-row";
import { usePushNotifications } from "./push-notifications";
import { useNotificationRemoval } from "./use-notification-removal";
import { LoadingState } from "../ui/loading-state";
import { usePullToRefresh } from "../query/pull-to-refresh";
import { useRefetchOnFocus } from "../query/refetch-on-focus";

export {
  readableNotificationMessage,
  type NotificationAction,
  type NotificationActionFor,
} from "./notification-row";

const pageSize = 50;

export type NotificationsScreenProps = {
  /** C2 C: a notice's direct action, which only the app knows how to open. */
  actionFor?: NotificationActionFor;
  /** The empty state's button, such as the client's «Volver al inicio» (C19b). */
  emptyAction?: { label: string; onPress: () => void };
  emptySupport: string;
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
    <View style={styles.notice}>
      <Text variant="cuerpo">
        Las notificaciones están desactivadas en este dispositivo. Actívalas para enterarte a tiempo
        de cambios y recordatorios.
      </Text>
      <TextButton label="Abrir Ajustes" onPress={openSettings} style={styles.noticeLink} />
    </View>
  );
}

/**
 * The Client inbox (C19, Rosa Emma): «Nuevas · N» and «Anteriores» in Lora
 * over white cards, each notice with its topic icon and, where the app gives
 * one, a direct action.
 */
export function NotificationsScreen({
  actionFor,
  emptyAction,
  emptySupport,
  fetcher,
  now = () => new Date(),
  backLabel,
  onBack,
  onOpen,
}: NotificationsScreenProps) {
  const queryClient = useQueryClient();
  const params = { limit: pageSize };
  const notifications = useListNotifications(params, {
    fetcher,
    query: { refetchOnMount: "always" },
  });
  const invalidate = () =>
    Promise.all([
      queryClient.invalidateQueries({
        queryKey: getListNotificationsQueryKey(params),
      }),
      queryClient.invalidateQueries({
        queryKey: getGetUnreadNotificationCountQueryKey(),
      }),
    ]);
  const queryKeys = [getListNotificationsQueryKey(params), getGetUnreadNotificationCountQueryKey()];
  useRefetchOnFocus(queryKeys);
  const refreshControl = usePullToRefresh(queryKeys);
  const markRead = useMarkNotificationRead({
    fetcher,
    mutation: { onSuccess: () => void invalidate() },
  });
  const markAllRead = useMarkAllNotificationsRead({
    fetcher,
    mutation: { onSuccess: () => void invalidate() },
  });
  const removal = useNotificationRemoval({ fetcher, onChanged: () => void invalidate() });

  const header = (action?: ReactNode) => (
    <ScreenTopBar
      action={action}
      backLabel={backLabel}
      fullBleed
      onBack={onBack}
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

  if (notifications.isError || notifications.data.status !== 200) {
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

  const items = notifications.data.data.items.filter((item) => !removal.isRemoved(item.id));
  const unread = items.filter((item) => !item.readAt);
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
        <EmptyState
          action={
            emptyAction === undefined ? undefined : (
              <PrimaryButton label={emptyAction.label} onPress={emptyAction.onPress} />
            )
          }
          icon="bell"
          message={emptySupport}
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
          <TextButton
            disabled={markAllRead.isPending}
            label="Marcar leídas"
            onPress={() => markAllRead.mutate()}
            style={styles.markRead}
          />
        ) : undefined,
      )}
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={refreshControl}
        testID="notifications-scroll"
      >
        {/* 19T: a centred 640 pt column on a Client tablet page. */}
        <TabletColumn gap={spacing.md} width={640}>
          <DeniedNotice />
          {unread.length > 0 ? section(`Nuevas · ${unread.length}`, unread) : null}
          {earlier.length > 0 ? section("Anteriores", earlier) : null}
        </TabletColumn>
      </ScrollView>
      {removal.toast}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.md, paddingBottom: spacing.xxl },
  // C19: «Marcar leídas» on a white pill at the end of the band's back row.
  markRead: {
    backgroundColor: colors.card,
    borderRadius: radii.pill,
    minHeight: 36,
    paddingHorizontal: spacing.mdLg,
  },
  // C19b: the soft 50 inset with its 1 pt 200 rule.
  notice: {
    ...surfaces.soft,
    alignItems: "flex-start",
    gap: spacing.smd,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.mdLg,
  },
  noticeLink: { minHeight: 32, paddingHorizontal: 0 },
  screen: { gap: spacing.md },
});
