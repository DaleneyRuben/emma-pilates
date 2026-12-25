import type { NotificationDto } from "@pilates/api-contracts";
import {
  Chevron,
  colors,
  formatNotificationTime,
  Glyph,
  type GlyphName,
  joinedCard,
  radii,
  spacing,
  surfaces,
  SwipeToRemove,
  Text,
  useRemoveAction,
} from "@pilates/mobile-core";
import { Fragment } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { notificationIcon } from "./notification-groups";
import { reviewLine } from "./review-notices";

// The rows read their swipe's «Borrar» to offer it to screen readers (E-F15).
function PendingRow({
  detail,
  icon,
  onPress,
  read,
  time,
  title,
}: {
  detail: string;
  icon: GlyphName;
  onPress: () => void;
  read: boolean;
  time: string;
  title: string;
}) {
  return (
    <Pressable
      {...useRemoveAction()}
      accessibilityLabel={`${title}. ${detail}. ${time}`}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {/* Board E-F07 (audit E24): the kind's icon on a disc, filled while unread. */}
      <View style={[styles.disc, !read && styles.discUnread]} testID="review-disc">
        <Glyph
          color={read ? colors.text : colors.onPrimary}
          name={icon}
          size={20}
          strokeWidth={1.7}
        />
      </View>
      <View style={styles.body}>
        <Text variant="titulo-fila">{title}</Text>
        <Text variant="secundario">{detail}</Text>
        <Text variant="secundario">{time}</Text>
      </View>
      {/* The unread dot sits by the chevron (E-F06, E-F07). */}
      <View style={styles.end}>
        {read ? null : <View style={styles.dot} testID="review-unread-dot" />}
        <Chevron direction="right" flush size={16} strokeWidth={1.5} tone="quiet" />
      </View>
    </Pressable>
  );
}

// Audit SE-07 (E-F07): a full rule between rows, none under a heading.
const Hairline = () => <View style={styles.hairline} testID="row-hairline" />;

function DecidedRow({ detail, title }: { detail: string; title: string }) {
  return (
    <View
      {...useRemoveAction()}
      accessibilityLabel={`${title}. ${detail}`}
      accessible
      style={styles.row}
    >
      <View style={styles.check}>
        <Glyph color={colors.text} name="check" size={14} strokeWidth={1.8} />
      </View>
      <View style={styles.body}>
        <Text variant="cuerpo">{title}</Text>
        <Text variant="secundario">{detail}</Text>
      </View>
    </View>
  );
}

/**
 * Walkthrough n.º 12 (E-F07): «Por revisar» between two lines, each receipt or
 * Freeze with whose it is and how much, opening its review; «Ya revisados»
 * right under it, one line between them (344u), with a ✓ and no chevron. Both swipe away (n.º 10).
 */
export function ReviewSections({
  decided,
  now,
  onOpen,
  onRemove,
  pending,
}: {
  decided: readonly NotificationDto[];
  now: Date;
  onOpen: (notification: NotificationDto) => void;
  onRemove: (notification: NotificationDto) => void;
  pending: readonly NotificationDto[];
}) {
  return (
    <>
      {pending.length === 0 ? null : (
        <View style={styles.card} testID="review-pending">
          <Text style={styles.heading} variant="titulo-seccion">
            Por revisar
          </Text>
          {pending.map((item, index) => {
            const line = reviewLine(item, now);
            const time = formatNotificationTime(item.createdAt, now);
            return (
              <Fragment key={item.id}>
                {index === 0 ? null : <Hairline />}
                <SwipeToRemove
                  onRemove={() => onRemove(item)}
                  testID={`notification-swipe-${item.id}`}
                >
                  <PendingRow
                    detail={line.detail}
                    icon={notificationIcon(item.type)}
                    onPress={() => onOpen(item)}
                    read={Boolean(item.readAt)}
                    time={time}
                    title={line.title}
                  />
                </SwipeToRemove>
              </Fragment>
            );
          })}
        </View>
      )}
      {decided.length === 0 ? null : (
        <View style={[styles.card, pending.length > 0 && joinedCard()]} testID="review-decided">
          <Text style={styles.heading} variant="titulo-seccion">
            Ya revisados
          </Text>
          {decided.map((item, index) => {
            const line = reviewLine(item, now);
            return (
              <Fragment key={item.id}>
                {index === 0 ? null : <Hairline />}
                <SwipeToRemove
                  onRemove={() => onRemove(item)}
                  testID={`notification-swipe-${item.id}`}
                >
                  <DecidedRow detail={line.detail} title={line.title} />
                </SwipeToRemove>
              </Fragment>
            );
          })}
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, gap: 2 },
  card: { ...surfaces.card, overflow: "hidden" },
  check: {
    alignItems: "center",
    backgroundColor: colors.card,
    borderColor: colors.borderSoft,
    borderRadius: 14,
    borderWidth: 1,
    height: 28,
    justifyContent: "center",
    marginTop: spacing.xxs,
    width: 28,
  },
  disc: {
    alignItems: "center",
    backgroundColor: colors.secondaryTint,
    borderRadius: 20,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  discUnread: { backgroundColor: colors.primary },
  dot: { backgroundColor: colors.primary, borderRadius: radii.pill, height: 8, width: 8 },
  // Level with the 40 pt disc, whatever the lines beside it take (E-F07).
  end: { alignItems: "center", flexDirection: "row", gap: spacing.md, height: 40 },
  hairline: { backgroundColor: colors.hairline, height: 1 },
  heading: { paddingBottom: spacing.xs, paddingTop: 14 },
  pressed: { opacity: 0.7 },
  row: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
});
