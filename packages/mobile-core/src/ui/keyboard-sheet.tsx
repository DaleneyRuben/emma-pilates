import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  type PropsWithChildren,
} from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  ScrollView,
  type StyleProp,
  StyleSheet,
  TextInput,
  type ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useFootFade } from "./foot-fade";
import { colors, spacing } from "./tokens";

/** The room kept between a focused field and the sheet's edges. */
export const sheetFieldRoom = spacing.xl;

// A field inside a `KeyboardSheetScroll` calls this when it gains the focus.
const RevealFocusedField = createContext<(() => void) | null>(null);

/** The sheet's reveal for a field's `onFocus`; nothing outside a sheet. */
export function useRevealFocusedField(): () => void {
  const reveal = useContext(RevealFocusedField);
  return reveal ?? noop;
}

const noop = () => undefined;

/**
 * The scrim of a bottom sheet with fields (item 4, 2026-12-04). The sheet
 * rises with the keyboard and drops back when it hides: a Modal never resizes
 * for the keyboard, on Android because it draws edge to edge, so the ground
 * pads itself above it on both platforms. It stops short of the status bar,
 * so a sheet that no longer fits scrolls inside `KeyboardSheetScroll`.
 */
export function KeyboardSheetFrame({
  children,
  style,
}: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  return (
    <KeyboardAvoidingView behavior="padding" style={styles.scrim} testID="keyboard-sheet-frame">
      <SafeAreaView edges={["top"]} style={[styles.room, style]}>
        {children}
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

/**
 * The sheet's content, scrolling when it does not fit above the keyboard. A
 * tap on a button acts while the keyboard is up, and the field that has the
 * focus scrolls into view with `sheetFieldRoom` around it: when it gains the
 * focus, when the keyboard shows and whenever the sheet's height changes.
 */
export function KeyboardSheetScroll({
  children,
  contentContainerStyle,
  footFade = false,
  style,
  testID,
}: PropsWithChildren<{
  contentContainerStyle?: StyleProp<ViewStyle>;
  /** Fades the sheet's end while there is more below (follow-up 379). */
  footFade?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}>) {
  const scroller = useRef<ScrollView>(null);
  const offset = useRef(0);
  const height = useRef(0);

  const reveal = useCallback(() => {
    const field = TextInput.State.currentlyFocusedInput();
    const frame = scroller.current?.getNativeScrollRef();
    if (field === null || field === undefined || frame === null || frame === undefined) return;
    // Measured against the visible frame, so the field's place in the content
    // is that plus how far the sheet has scrolled.
    field.measureLayout(
      frame,
      (_x, y, _width, fieldHeight) => {
        const top = offset.current + y - sheetFieldRoom;
        const bottom = offset.current + y + fieldHeight + sheetFieldRoom;
        if (top < offset.current) {
          scroller.current?.scrollTo({ animated: true, y: Math.max(0, top) });
        } else if (height.current > 0 && bottom > offset.current + height.current) {
          scroller.current?.scrollTo({ animated: true, y: bottom - height.current });
        }
      },
      noop,
    );
  }, []);
  // On a focus the keyboard may still be on its way: look again next frame.
  const revealSoon = useCallback(() => {
    requestAnimationFrame(reveal);
  }, [reveal]);

  useEffect(() => {
    const shown = Keyboard.addListener("keyboardDidShow", reveal);
    return () => shown.remove();
  }, [reveal]);

  const { fade, handlers } = useFootFade(
    {
      onLayout: (event: LayoutChangeEvent) => {
        height.current = event.nativeEvent.layout.height;
        reveal();
      },
      onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
        offset.current = event.nativeEvent.contentOffset.y;
      },
      scrollEventThrottle: 16,
    },
    { enabled: footFade, ground: "card" },
  );

  return (
    <RevealFocusedField.Provider value={revealSoon}>
      <ScrollView
        bounces={false}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={contentContainerStyle}
        keyboardShouldPersistTaps="handled"
        {...handlers}
        ref={scroller}
        style={[styles.scroll, style]}
        testID={testID}
      >
        {children}
      </ScrollView>
      {fade}
    </RevealFocusedField.Provider>
  );
}

const styles = StyleSheet.create({
  room: { flex: 1, justifyContent: "flex-end", paddingTop: spacing.lg },
  scrim: { backgroundColor: colors.scrim, flex: 1 },
  // Its content's height, never more than the room left above the keyboard.
  scroll: { flexGrow: 0 },
});
