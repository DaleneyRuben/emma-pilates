import { NavigationContext } from "@react-navigation/native";
import { useContext, useEffect, useEffectEvent } from "react";
import {
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from "react-native";

import { Glyph } from "./glyph";
import { NoticeLayer } from "./notice-layer";
import { useTakeNoticeRoom } from "./notice-room";
import { useNoticeBottom } from "./screen";
import { Text } from "./text";
import { colors, shadows, spacing } from "./tokens";

export type BrandToastProps = {
  /** What could not be done: the alert in place of the check. */
  failed?: boolean;
  /** In its place among the content, such as under a title (E-D39), instead of over the foot. */
  inline?: boolean;
  /** One line under the title, such as «Te quedan 9 clases en tu plan». */
  note?: string;
  /** Overrides, such as a larger bottom inset on a screen without a tab bar. */
  style?: StyleProp<ViewStyle>;
  testID?: string;
  title: string;
} & (
  | {
      /**
       * The kit's brief notice (C02h4, C02l `aviso-breve`): a `compacto-600`
       * title beside an 18 pt check and no ×; it leaves on a timer.
       */
      brief: true;
      /** At the staff boards' size: a 20 pt check and a 16/500 title (E-P08a). */
      large?: boolean;
      onClose?: undefined;
    }
  | { brief?: false; large?: undefined; onClose: () => void }
);

/**
 * The confirmation toast (follow-up 225 §7): Rosa profundo, radius 14, a
 * white `titulo-fila` title and `cuerpo` note (follow-up 285), a check, a 44 pt × to close it. Render it as the last child of the
 * `Screen`: it floats 16 above the screen's bottom edge, which on a tab screen
 * is the tab bar. It never closes on its own; pair it with `useStickyNotice`.
 */
export function BrandToast({ inline = false, style, ...props }: BrandToastProps) {
  if (inline) return <ToastCard {...props} style={[styles.inline, style]} />;
  return <FloatingToast {...props} style={style} />;
}

function FloatingToast({ style, ...props }: ToastCardProps) {
  const bottom = useNoticeBottom();
  const takeRoom = useTakeNoticeRoom();
  return (
    <NoticeLayer>
      <ToastCard {...props} onLayout={takeRoom} style={[{ bottom }, style]} />
    </NoticeLayer>
  );
}

type ToastCardProps = Omit<BrandToastProps, "brief" | "inline" | "large" | "onClose"> & {
  brief?: boolean;
  large?: boolean;
  onClose?: () => void;
  onLayout?: ViewProps["onLayout"];
};

function ToastCard({
  brief = false,
  failed = false,
  large = false,
  note,
  onClose,
  onLayout,
  style,
  testID,
  title,
}: ToastCardProps) {
  const small = brief && !large;
  return (
    <View
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
      onLayout={onLayout}
      style={[styles.toast, brief && styles.brief, style]}
      testID={testID}
    >
      <Glyph
        color={colors.white}
        name={failed ? "alert" : "check"}
        size={small ? 18 : 20}
        strokeWidth={brief ? 1.7 : 1.8}
      />
      <View style={styles.text}>
        <Text tone="onDark" variant={small ? "compacto-600" : "titulo-fila"}>
          {title}
        </Text>
        {note === undefined ? null : (
          <Text tone="onDark" variant="compacto">
            {note}
          </Text>
        )}
      </View>
      {onClose === undefined ? null : (
        <Pressable
          accessibilityLabel="Cerrar aviso"
          accessibilityRole="button"
          onPress={onClose}
          style={styles.close}
        >
          <Glyph color={colors.white} name="cross" size={16} strokeWidth={1.8} />
        </Pressable>
      )}
    </View>
  );
}

/**
 * A notice that a navigation carried in its params («Reserva confirmada»,
 * «Pago aprobado»): the screen shows it while the param is set. Unlike
 * `useTransientNotice` it never times out; `dismiss` clears the param when the
 * screen loses focus, and the toast's × calls the same `dismiss`. Outside a
 * navigator (the unit specs) only the × closes it.
 */
export function useStickyNotice<T>(notice: T | undefined, dismiss: () => void): T | null {
  const navigation = useContext(NavigationContext);
  const clear = useEffectEvent(dismiss);
  const showing = notice !== undefined;

  useEffect(() => {
    if (navigation === undefined || !showing) return undefined;
    return navigation.addListener("blur", () => clear());
  }, [navigation, showing]);

  return notice ?? null;
}

const styles = StyleSheet.create({
  brief: { paddingRight: spacing.mdLg },
  // C05g4: the 44 pt target does not stretch a one-line notice.
  close: {
    alignItems: "center",
    height: 44,
    justifyContent: "center",
    marginVertical: -spacing.smLg,
    width: 44,
  },
  inline: { bottom: 0, left: 0, position: "relative", right: 0 },
  text: { flex: 1, gap: spacing.xxs },
  toast: {
    ...shadows.toast,
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: 18,
    flexDirection: "row",
    gap: spacing.smLg,
    left: spacing.lg,
    paddingBottom: spacing.md,
    paddingLeft: spacing.mdLg,
    paddingRight: spacing.xs,
    paddingTop: spacing.md,
    position: "absolute",
    right: spacing.lg,
  },
});
