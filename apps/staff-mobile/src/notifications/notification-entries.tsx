import type { NotificationDto } from "@pilates/api-contracts";
import {
  formatNotificationTime,
  NoticeRow as Aviso,
  spacing,
  SwipeToRemove,
  TextButton,
  usePushNotifications,
} from "@pilates/mobile-core";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { RowCard } from "../ui/card-pieces";
import { PlainRow, rowIndent } from "../ui/plain-rows";
import { noticeWords } from "./notice-lines";
import { type NotificationEntry, notificationIcon } from "./notification-groups";
import { feedbackLine } from "./review-notices";

// ADR-0067: once permission is denied the app never asks again; the inbox
// offers a deliberate way to the system settings instead.
export function DeniedNotice() {
  const { permissionStatus, openSettings } = usePushNotifications();
  if (permissionStatus !== "denied") return null;
  return (
    // E-F06a: the kit aviso with the bell, «Abrir Ajustes» inside it.
    <Aviso
      action={{ label: "Abrir Ajustes", onPress: openSettings }}
      icon="bell"
      message="Las notificaciones están desactivadas."
      testID="notifications-denied-notice"
    />
  );
}

function NoticeRow({
  indent = false,
  notification,
  now,
  onOpen,
  onRemove,
  titled = true,
}: {
  indent?: boolean;
  notification: NotificationDto;
  now: Date;
  onOpen: (notification: NotificationDto) => void;
  onRemove?: (notification: NotificationDto) => void;
  /** Left out under a group that already says what happened. */
  titled?: boolean;
}) {
  const unread = !notification.readAt;
  // Walkthrough n.º 11 (E-F20): a comment says who wrote it and how it begins.
  const comment = notification.feedback !== undefined && notification.feedback !== null;
  const words = comment ? null : noticeWords(notification);
  const line =
    words === null
      ? feedbackLine(notification, now)
      : {
          title: titled ? words.title : (words.detail ?? words.title),
          detail: titled ? words.detail : undefined,
          time: formatNotificationTime(notification.createdAt, now),
        };
  const spoken = comment ? line.title : [line.title, line.detail].filter(Boolean).join(". ");
  const row = (
    <PlainRow
      accessibilityLabel={unread ? `${spoken}, sin leer` : spoken}
      // E-F06: only a group carries an arrow, down or up.
      chevron="none"
      detail={line.detail}
      detailWhole
      dot={unread}
      icon={indent ? undefined : notificationIcon(notification.type)}
      indent={indent}
      label={line.title}
      notice="message"
      onPress={() => onOpen(notification)}
      testID={`notification-row-${notification.id}`}
      time={"time" in line ? line.time : undefined}
    />
  );
  // Walkthrough n.º 10 (E-F15): one notice at a time swipes away.
  return onRemove === undefined ? (
    row
  ) : (
    <SwipeToRemove
      onRemove={() => onRemove(notification)}
      testID={`notification-swipe-${notification.id}`}
    >
      {row}
    </SwipeToRemove>
  );
}

/** Under its group a notice starts where the group's words do: past the disc. */
NoticeRow.rowLine = rowIndent;

/** Every entry between two lines: a group opens in place to list its notices. */
export function NotificationEntries({
  entries,
  now = new Date(),
  onOpen,
  onRemove,
  onSeeAllComments,
}: {
  entries: NotificationEntry[];
  now?: Date;
  onOpen: (notification: NotificationDto) => void;
  onRemove?: (notification: NotificationDto) => void;
  /** E-F20: the comments group ends with «Ver todos los comentarios». */
  onSeeAllComments?: () => void;
}) {
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set());
  const toggle = (key: string) =>
    setOpened((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  return (
    <RowCard testID="notification-entries">
      {entries.flatMap((entry) => {
        if (entry.kind === "single") {
          return [
            <NoticeRow
              key={entry.key}
              notification={entry.notification}
              now={now}
              onOpen={onOpen}
              onRemove={onRemove}
            />,
          ];
        }
        const open = opened.has(entry.key);
        const newest = entry.items[0];
        // The group says what happened; its notices say which.
        const sameTitle = entry.items.every((item) => item.title === newest?.title);
        const unread = entry.unreadCount > 0 ? `, ${entry.unreadCount} sin leer` : "";
        return [
          <PlainRow
            accessibilityLabel={`${entry.label}${unread}`}
            accessibilityState={{ expanded: open }}
            chevron={open ? "up" : "down"}
            // E-F06b: an opened group drops the time; its notices carry theirs.
            detail={
              [
                entry.unreadCount > 0 ? `${entry.unreadCount} sin leer` : null,
                open || newest === undefined ? null : formatNotificationTime(newest.createdAt, now),
              ]
                .filter(Boolean)
                .join(" · ") || undefined
            }
            // «Hace 2 horas» whole with large letters (STB-037).
            detailWhole
            dot={entry.unreadCount > 0}
            icon={notificationIcon(entry.key)}
            key={entry.key}
            label={entry.label}
            notice="group"
            onPress={() => toggle(entry.key)}
            testID={`notification-group-${entry.key}`}
          />,
          ...(open
            ? entry.items.map((item) => (
                <NoticeRow
                  indent
                  key={item.id}
                  notification={item}
                  now={now}
                  onOpen={onOpen}
                  onRemove={onRemove}
                  titled={!sameTitle}
                />
              ))
            : []),
          ...(open && entry.key === "feedback_received" && onSeeAllComments !== undefined
            ? [
                <View key="see-all-comments" style={styles.seeAll} testID="see-all-comments">
                  <TextButton label="Ver todos los comentarios" onPress={onSeeAllComments} />
                </View>,
              ]
            : []),
        ];
      })}
    </RowCard>
  );
}

const styles = StyleSheet.create({
  // Audit SE-08 (E-F20): the link sits at the opened notices' indent.
  seeAll: {
    alignItems: "flex-start",
    paddingBottom: spacing.xs,
    paddingLeft: rowIndent,
    paddingTop: spacing.xs,
  },
});
