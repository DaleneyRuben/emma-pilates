import type { AdminFeedbackDto } from "@pilates/api-contracts";
import {
  Chevron,
  colors,
  Glyph,
  PersonAvatar,
  radii,
  SmallButton,
  spacing,
  surfaces,
  Text,
} from "@pilates/mobile-core";
import { Fragment } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { appWords, commentTime, typeWords } from "./comment-words";

function CommentRow({
  comment,
  now,
  onOpen,
  selected,
}: {
  comment: AdminFeedbackDto;
  now: Date;
  onOpen: () => void;
  selected: boolean;
}) {
  // Rule 32: the comment open beside the list (F18T) is filled rosa profundo.
  const tone = selected ? "onDark" : "ink";
  const time = commentTime(comment.createdAt, now);
  const kind = `${typeWords[comment.type]} · ${appWords[comment.app]}`;
  return (
    <Pressable
      accessibilityLabel={`${comment.senderName}, ${time}. ${kind}. ${comment.text}`}
      accessibilityRole="button"
      accessibilityState={selected ? { selected } : undefined}
      onPress={onOpen}
      style={({ pressed }) => [styles.row, selected && styles.selected, pressed && styles.pressed]}
    >
      {/* Board E-F18 (audit E25): her initials on a filled rosa 600 disc. */}
      <PersonAvatar name={comment.senderName} onEmphasis={selected} photoUri={null} size={40} />
      <View style={styles.rowBody}>
        <View style={styles.rowHead}>
          <Text style={styles.name} tone={tone} variant="titulo-fila">
            {comment.senderName}
          </Text>
          <Text tone={tone} variant="secundario">
            {time}
          </Text>
        </View>
        <Text tone={tone} variant="secundario">
          {kind}
        </Text>
        <Text numberOfLines={2} tone={tone} variant="cuerpo">
          {comment.text}
        </Text>
      </View>
      {selected ? null : <Chevron size={18} strokeWidth={1.7} />}
    </Pressable>
  );
}

/**
 * E-F18, E-F25, E-F26: one tab's comments as rows of one white card split by
 * hairlines, each opening E-F19.
 */
export function CommentsList({
  comments,
  now,
  onOpen,
  selectedId = null,
}: {
  comments: AdminFeedbackDto[];
  now: Date;
  onOpen: (comment: AdminFeedbackDto) => void;
  selectedId?: string | null;
}) {
  return (
    <View style={styles.card} testID="comments-card">
      {comments.map((comment, index) => (
        <Fragment key={comment.id}>
          {index === 0 ? null : <View style={styles.hairline} testID="comments-hairline" />}
          <CommentRow
            comment={comment}
            now={now}
            onOpen={() => onOpen(comment)}
            selected={comment.id === selectedId}
          />
        </Fragment>
      ))}
    </View>
  );
}

/** E-F18 «Filtrar» after its tag, with the count of filters on once there are any. */
export function FilterButton({ count, onPress }: { count: number; onPress: () => void }) {
  // Audit SE-20 (E-F18): off, the kit's small outline button; filled once on.
  if (count === 0) return <SmallButton icon="tag" label="Filtrar" onPress={onPress} />;
  const label = `Filtrar · ${count}`;
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.filterOn, pressed && styles.pressed]}
    >
      <Glyph color={colors.white} name="tag" size={16} strokeWidth={1.7} />
      <Text tone="onDark" variant="boton-chico">
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { ...surfaces.card, overflow: "hidden" },
  filterOn: {
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: colors.primary,
    borderColor: colors.primary,
    borderRadius: radii.pill,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.smd,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: spacing.mdLg,
  },
  // Board E-F18 (audit E25): the dividers keep the row's 16 pt inset.
  hairline: { backgroundColor: colors.hairline, height: 1, marginHorizontal: spacing.lg },
  name: { flex: 1 },
  pressed: { opacity: 0.7 },
  row: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  rowBody: { flex: 1, gap: 3, minWidth: 0 },
  selected: { backgroundColor: colors.primary },
  rowHead: { flexDirection: "row", gap: spacing.sm, justifyContent: "space-between" },
});
