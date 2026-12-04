import { useEffect, useEffectEvent } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { Glyph, type GlyphName } from "./glyph";
import { useNoticeBottom } from "./screen";
import { Text } from "./text";
import { colors, radii, shadows, spacing } from "./tokens";

/**
 * Walkthrough n.º 10 (C19d, E-F15): «Notificación borrada» with «Deshacer»
 * on the 600 ground, over the tab bar. It leaves by itself after a few
 * seconds; render it as the last child of the `Screen`.
 */
export function UndoToast({
  actionLabel = "Deshacer",
  durationMs = 5000,
  icon = "check",
  onAction,
  onExpire,
  title,
}: {
  actionLabel?: string;
  durationMs?: number;
  /** The glyph before the title: `trash` for a removal (C19d, E-F15a). */
  icon?: GlyphName;
  onAction: () => void;
  onExpire: () => void;
  title: string;
}) {
  const bottom = useNoticeBottom();
  const expire = useEffectEvent(onExpire);
  useEffect(() => {
    const timer = setTimeout(() => expire(), durationMs);
    return () => clearTimeout(timer);
  }, [durationMs, title]);

  return (
    <View
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
      style={[styles.toast, { bottom }]}
      testID="undo-toast"
    >
      <Glyph color={colors.onEmphasis} name={icon} size={18} strokeWidth={1.7} />
      <Text style={styles.title} tone="onDark" variant="compacto-600">
        {title}
      </Text>
      <Pressable
        accessibilityLabel={actionLabel}
        accessibilityRole="button"
        hitSlop={spacing.sm}
        onPress={onAction}
      >
        <Text tone="onDark" variant="enlace">
          {actionLabel}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { flex: 1 },
  toast: {
    ...shadows.hero,
    alignItems: "center",
    backgroundColor: colors.emphasis,
    borderRadius: radii.button,
    flexDirection: "row",
    gap: spacing.smLg,
    left: spacing.lg,
    paddingHorizontal: spacing.mdLg,
    paddingVertical: spacing.md,
    position: "absolute",
    right: spacing.lg,
  },
});
