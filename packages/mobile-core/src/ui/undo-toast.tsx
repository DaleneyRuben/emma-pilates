import { useEffect, useEffectEvent } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { Glyph, type GlyphName } from "./glyph";
import { NoticeLayer } from "./notice-layer";
import { useTakeNoticeRoom } from "./notice-room";
import { useNoticeBottom } from "./screen";
import { Text } from "./text";
import { colors, radii, shadows, spacing } from "./tokens";

/** How long a notice with an action stays (E-K04, E-K08; notices last 8 s). */
export const actionToastMilliseconds = 8000;

/**
 * Walkthrough n.º 10 (C19d, E-F15): «Notificación borrada» with «Deshacer»
 * on the 600 ground, over the tab bar. It leaves by itself after a few
 * seconds; render it as the last child of the `Screen`.
 *
 * `variant="action"` is the board's `aviso-breve` with an action (E-K04
 * «Deshacer», E-K08 «Anotar»): a 20 pt glyph, a 16/600 title, the action as a
 * link or a white pill, and a «Cerrar aviso» X; it leaves after 8 s.
 */
export function UndoToast({
  actionLabel = "Deshacer",
  actionLook = "link",
  durationMs,
  icon = "check",
  large = false,
  onAction,
  onExpire,
  title,
  variant = "brief",
}: {
  actionLabel?: string;
  /** `pill` draws the action as a small white button (E-K08 «Anotar»). */
  actionLook?: "link" | "pill";
  durationMs?: number;
  /** The glyph before the title: `trash` for a removal (C19d, E-F15a). */
  icon?: GlyphName;
  onAction: () => void;
  /** The timer ran out, or the X closed it. */
  onExpire: () => void;
  title: string;
  /** `brief` at the staff boards' size: a 20 pt check and a 16/500 title (E-H12a). */
  large?: boolean;
  variant?: "action" | "brief";
}) {
  const bottom = useNoticeBottom();
  const takeRoom = useTakeNoticeRoom();
  const expire = useEffectEvent(onExpire);
  const withAction = variant === "action";
  const lasts = durationMs ?? (withAction ? actionToastMilliseconds : 5000);
  useEffect(() => {
    const timer = setTimeout(() => expire(), lasts);
    return () => clearTimeout(timer);
  }, [lasts, title]);

  const big = withAction || large;
  const pill = actionLook === "pill";
  return (
    <NoticeLayer>
      <View
        accessibilityLiveRegion="polite"
        accessibilityRole="alert"
        onLayout={takeRoom}
        style={[styles.toast, withAction && styles.withAction, { bottom }]}
        testID="undo-toast"
      >
        <Glyph
          color={colors.white}
          name={icon}
          size={big ? 20 : 18}
          strokeWidth={withAction ? 1.8 : 1.7}
        />
        <View style={styles.words}>
          <Text style={styles.title} tone="onDark" variant={big ? "titulo-fila" : "compacto-600"}>
            {title}
          </Text>
          <Pressable
            accessibilityLabel={actionLabel}
            accessibilityRole="button"
            hitSlop={pill ? undefined : spacing.sm}
            onPress={onAction}
            style={pill ? styles.pill : withAction ? styles.link : undefined}
          >
            <Text tone={pill ? "ink" : "onDark"} variant={pill ? "boton-chico" : "enlace"}>
              {actionLabel}
            </Text>
          </Pressable>
        </View>
        {withAction ? (
          <Pressable
            accessibilityLabel="Cerrar aviso"
            accessibilityRole="button"
            onPress={onExpire}
            style={styles.close}
          >
            <Glyph color={colors.white} name="cross" size={16} strokeWidth={1.7} />
          </Pressable>
        ) : null}
      </View>
    </NoticeLayer>
  );
}

const styles = StyleSheet.create({
  close: {
    alignItems: "center",
    height: 44,
    justifyContent: "center",
    marginVertical: -spacing.smLg,
    width: 44,
  },
  link: {
    justifyContent: "center",
    marginVertical: -spacing.smLg,
    minHeight: 44,
    // None at the left: under the title, both start at the same place (STA-036).
    paddingRight: spacing.smd,
  },
  pill: {
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: radii.cell,
    justifyContent: "center",
    marginVertical: -spacing.smLg,
    minHeight: 44,
    paddingHorizontal: spacing.smLg,
  },
  // Under this width the title gives the action its own line. The minimum
  // is what parts them: a basis alone shrinks beside the action.
  title: { flexBasis: 140, flexGrow: 1, flexShrink: 1, minWidth: 140 },
  toast: {
    ...shadows.hero,
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: radii.button,
    flexDirection: "row",
    gap: spacing.smLg,
    left: spacing.lg,
    paddingHorizontal: spacing.mdLg,
    paddingVertical: spacing.md,
    position: "absolute",
    right: spacing.lg,
  },
  words: {
    alignItems: "center",
    columnGap: spacing.smLg,
    flex: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: spacing.lg,
  },
  withAction: { ...shadows.floating, paddingRight: spacing.xs },
});
