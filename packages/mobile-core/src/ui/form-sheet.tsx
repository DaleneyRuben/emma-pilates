import { useMemo, useRef, type PropsWithChildren } from "react";
import {
  Animated,
  Modal,
  PanResponder,
  Pressable,
  type StyleProp,
  StyleSheet,
  useWindowDimensions,
  View,
  type ViewStyle,
} from "react-native";

import { KeyboardSheetFrame, KeyboardSheetScroll } from "./keyboard-sheet";
import { SheetClose } from "./sheet-header";
import { SheetGrabber } from "./sheet-pieces";
import { tabletPageMargin, useIsTablet } from "./tablet-layout";
import { colors, radii, shadows, spacing } from "./tokens";

/** The tablet form sheet's width (design principles §2, OQ-2 option a). */
export const formSheetWidth = 540;

const swipeDistance = 80;
const swipeVelocity = 0.5;

/** A drag down of 80 pt, or a quick flick down, closes the phone sheet. */
export function swipeClosesSheet(dy: number, vy: number): boolean {
  return dy >= swipeDistance || (dy > 0 && vy >= swipeVelocity);
}

type FormSheetProps = PropsWithChildren<{
  visible: boolean;
  /** The X, a tap on the scrim, a swipe down and Android back. A sheet whose
   * «Ahora no» meant something (decline, snooze) passes that handler. */
  onClose: () => void;
  /** A request is in flight: nothing closes the sheet, the X is disabled. */
  locked?: boolean;
  closeTestID?: string;
  testID?: string;
  /** `scroll` (the default) keeps fields above the keyboard and scrolls when
   * the content no longer fits; `fill` takes the screen's height for a list
   * of its own (the country picker). */
  layout?: "fill" | "scroll";
  contentStyle?: StyleProp<ViewStyle>;
}>;

/**
 * Every sheet of both apps (design principles §2, 2026-12-09). On a phone the
 * white sheet rises from the bottom with its 36×5 grabber; on a tablet it is
 * a centred 540 form sheet, as iPadOS and Android tablets present sheets,
 * without the grabber. Both keep the small X at the top right. The sheet
 * closes on the X, a tap on the scrim, a swipe down (phone; a plain
 * `PanResponder`, no native code) or Android back, never from a link in its
 * body.
 */
export function FormSheet({
  children,
  closeTestID,
  contentStyle,
  layout = "scroll",
  locked = false,
  onClose,
  testID,
  visible,
}: FormSheetProps) {
  const tablet = useIsTablet();
  const { width } = useWindowDimensions();
  const close = () => {
    if (!locked) onClose();
  };
  const closeRef = useRef(close);
  closeRef.current = close;
  const drag = useRef(new Animated.Value(0)).current;
  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_event, gesture) => gesture.dy > 4,
        onPanResponderMove: (_event, gesture) => drag.setValue(Math.max(0, gesture.dy)),
        onPanResponderRelease: (_event, gesture) => {
          if (swipeClosesSheet(gesture.dy, gesture.vy)) {
            drag.setValue(0);
            closeRef.current();
          } else {
            Animated.spring(drag, { toValue: 0, useNativeDriver: false }).start();
          }
        },
        onPanResponderTerminate: () => drag.setValue(0),
        onStartShouldSetPanResponder: () => true,
      }),
    [drag],
  );

  const fill = layout === "fill";
  const body = fill ? (
    <View style={[styles.content, styles.fillContent, contentStyle]}>{children}</View>
  ) : (
    <KeyboardSheetScroll
      contentContainerStyle={[styles.content, contentStyle]}
      testID={testID === undefined ? undefined : `${testID}-scroll`}
    >
      {children}
    </KeyboardSheetScroll>
  );

  return (
    <Modal
      animationType={tablet ? "fade" : "slide"}
      onRequestClose={close}
      testID={testID === undefined ? undefined : `${testID}-modal`}
      transparent
      visible={visible}
    >
      <KeyboardSheetFrame style={tablet ? styles.roomTablet : fill ? styles.roomFill : undefined}>
        <Pressable
          accessible={false}
          importantForAccessibility="no"
          onPress={close}
          style={StyleSheet.absoluteFill}
          testID="sheet-scrim"
        />
        <Animated.View
          style={[
            styles.sheet,
            tablet
              ? [styles.tablet, { width: Math.min(formSheetWidth, width - 2 * tabletPageMargin) }]
              : styles.phone,
            fill && (tablet ? styles.fillTablet : styles.fillPhone),
            tablet ? null : { transform: [{ translateY: drag }] },
          ]}
          testID={testID}
        >
          {tablet ? null : (
            <View {...pan.panHandlers} style={styles.dragZone} testID="sheet-drag-zone">
              <SheetGrabber />
            </View>
          )}
          {body}
          <SheetClose disabled={locked} onPress={close} testID={closeTestID} />
        </Animated.View>
      </KeyboardSheetFrame>
    </Modal>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.md },
  // The 12 pt above the grabber and the 16 pt under it drag the sheet too.
  dragZone: {
    marginHorizontal: -spacing.lg,
    marginTop: -spacing.md,
    paddingBottom: spacing.lg,
    paddingTop: spacing.md,
  },
  fillContent: { flex: 1 },
  fillPhone: { flex: 1 },
  fillTablet: { height: "80%" },
  phone: {
    borderTopLeftRadius: radii.band,
    borderTopRightRadius: radii.band,
    paddingBottom: spacing.xxl + spacing.xxs,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  roomFill: { paddingTop: 84 },
  roomTablet: { alignItems: "center", justifyContent: "center", paddingBottom: spacing.lg },
  sheet: {
    ...shadows.sheet,
    backgroundColor: colors.card,
    flexShrink: 1,
  },
  tablet: {
    borderRadius: radii.band,
    paddingBottom: spacing.xl,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
  },
});
