import {
  colors,
  Glyph,
  KeyboardSheetFrame,
  KeyboardSheetScroll,
  radii,
  shadows,
  SheetGrabber,
  spacing,
} from "@pilates/mobile-core";
import { useState, type PropsWithChildren } from "react";
import {
  Animated,
  Modal,
  PanResponder,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";

import { useIsTablet } from "../ui/use-is-tablet";

const tabletWidth = 540;
const tabletMargin = 32;
const closeColor = "rgba(147,97,93,0.7)";

/**
 * The sheet pattern (design principles §2) for a sheet with its own list, the
 * «Agregar una clienta» search (E-H12b): the grabber on a phone, the content,
 * the small X; it closes on the X, the scrim, a swipe down or Android back. On
 * a tablet it is a centred 540 form sheet. It mirrors mobile-core's
 * `FormSheet`, which the core package does not export yet (see the handover).
 */
export function SearchSheetFrame({
  children,
  onClose,
  testID,
  visible,
}: PropsWithChildren<{ onClose: () => void; testID: string; visible: boolean }>) {
  const tablet = useIsTablet();
  const { width } = useWindowDimensions();
  const [drag] = useState(() => new Animated.Value(0));
  const pan = PanResponder.create({
    onMoveShouldSetPanResponder: (_event, gesture) => gesture.dy > 4,
    onPanResponderMove: (_event, gesture) => drag.setValue(Math.max(0, gesture.dy)),
    onPanResponderRelease: (_event, gesture) => {
      if (gesture.dy > 120 || gesture.vy > 0.8) {
        drag.setValue(0);
        onClose();
      } else {
        Animated.spring(drag, { toValue: 0, useNativeDriver: false }).start();
      }
    },
    onPanResponderTerminate: () => drag.setValue(0),
    onStartShouldSetPanResponder: () => true,
  });
  return (
    <Modal
      animationType={tablet ? "fade" : "slide"}
      onRequestClose={onClose}
      transparent
      visible={visible}
    >
      <KeyboardSheetFrame style={tablet ? styles.roomTablet : undefined}>
        <Pressable
          accessible={false}
          importantForAccessibility="no"
          onPress={onClose}
          style={StyleSheet.absoluteFill}
          testID="sheet-scrim"
        />
        <Animated.View
          style={[
            styles.sheet,
            tablet
              ? [styles.tablet, { width: Math.min(tabletWidth, width - 2 * tabletMargin) }]
              : [styles.phone, { transform: [{ translateY: drag }] }],
          ]}
          testID={testID}
        >
          {tablet ? null : (
            <View {...pan.panHandlers} style={styles.dragZone} testID="sheet-drag-zone">
              <SheetGrabber />
            </View>
          )}
          <KeyboardSheetScroll contentContainerStyle={styles.content}>
            {children}
          </KeyboardSheetScroll>
          <Pressable
            accessibilityLabel="Cerrar"
            accessibilityRole="button"
            onPress={onClose}
            style={styles.close}
          >
            <Glyph color={closeColor} name="cross" size={20} strokeWidth={1.8} />
          </Pressable>
        </Animated.View>
      </KeyboardSheetFrame>
    </Modal>
  );
}

const styles = StyleSheet.create({
  close: {
    alignItems: "center",
    height: 44,
    justifyContent: "center",
    position: "absolute",
    right: spacing.sm,
    top: 6,
    width: 44,
  },
  content: { gap: spacing.md },
  dragZone: {
    marginHorizontal: -spacing.lg,
    marginTop: -spacing.md,
    paddingBottom: spacing.lg,
    paddingTop: spacing.md,
  },
  phone: {
    borderTopLeftRadius: radii.band,
    borderTopRightRadius: radii.band,
    paddingBottom: spacing.xxl + spacing.xxs,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  roomTablet: { alignItems: "center", justifyContent: "center", paddingBottom: spacing.lg },
  sheet: { ...shadows.sheet, backgroundColor: colors.card, flexShrink: 1 },
  tablet: {
    borderRadius: radii.band,
    paddingBottom: spacing.xl,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
  },
});
