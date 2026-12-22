import {
  useEffect,
  useRef,
  useState,
  type PropsWithChildren,
  type ReactNode,
  type RefObject,
} from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  ScrollView,
  type StyleProp,
  type View,
  type ViewStyle,
} from "react-native";

import { useRevealAboveKeyboard } from "./keyboard-reveal";
import { StatusVeil, useBandScroll, useFootScroll } from "./screen";
import { useScrollFade } from "./scroll-fade";

/**
 * A form's scrolling column that moves up above the keyboard. Android draws
 * edge to edge (Expo 57), so the window no longer resizes for the keyboard
 * and the form pads itself there too (MOB-058). A `footer`, such as a
 * pinned submit button, rises with it.
 *
 * `revealEndWithKeyboard` is for a form that ends with its only text field
 * and a line under it (walkthrough finding 96, Enviar comentarios): the system
 * keeps the caret in view, not that line, so once the keyboard is up, and
 * whenever the column shrinks while it is, the form scrolls to its end. A
 * form may turn it on only while its last field has the focus.
 *
 * On a tab screen a form with no `footer` runs to the screen's foot under the
 * floating bar (`useFootScroll`); a pinned footer keeps it above.
 */
export function FormScrollView({
  band = false,
  children,
  contentContainerStyle,
  fade: fades = true,
  footer,
  footScroll = true,
  keyboardDismissMode,
  keyboardVerticalOffset,
  revealAboveKeyboard,
  revealEndWithKeyboard = false,
  revealTopOn = null,
  scrollRef,
  style,
  testID,
}: PropsWithChildren<{
  /** The header band scrolls inside the form (sign-in): reach the screen's edges. */
  band?: boolean;
  contentContainerStyle?: StyleProp<ViewStyle>;
  /** Off where no fixed title stands over the form (the sign-in sheets). */
  fade?: boolean;
  footer?: ReactNode;
  /** Off for a form whose wrapper reaches the foot itself (`useFootScroll`). */
  footScroll?: boolean;
  /** «on-drag» lets a long form put the keyboard away (tester BUG2, Reportar una falla). */
  keyboardDismissMode?: "interactive" | "none" | "on-drag";
  keyboardVerticalOffset?: number;
  /** What must show whole above the open keyboard: the sign-in's button (owner, 2026-12-22). */
  revealAboveKeyboard?: RefObject<View | null>;
  revealEndWithKeyboard?: boolean;
  /**
   * A notice the form shows above its fields (a server error, a wait): when it
   * appears or changes, the form scrolls back to its top to show it (E2).
   */
  revealTopOn?: string | null;
  /** Lets the form scroll back to a field it marks (walkthrough n.º 15). */
  scrollRef?: RefObject<ScrollView | null>;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}>) {
  const ownScroller = useRef<ScrollView>(null);
  const scroller = scrollRef ?? ownScroller;
  const bleed = useBandScroll();
  const reachFoot = footScroll && footer === undefined;
  const foot = useFootScroll({
    contentContainerStyle: band
      ? [bleed.contentContainerStyle, contentContainerStyle]
      : contentContainerStyle,
    style: [{ flex: 1 }, style],
  });
  const keyboardUp = useRef(false);
  // Rule 4 (audit row 16): once the band has scrolled, veil the status bar.
  const [scrolled, setScrolled] = useState(false);
  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const moved = event.nativeEvent.contentOffset.y > 0;
    if (moved !== scrolled) setScrolled(moved);
  };
  const reveal = useRef(revealEndWithKeyboard);
  const revealEnd = () => {
    if (reveal.current && keyboardUp.current) scroller.current?.scrollToEnd({ animated: true });
  };

  const above = useRevealAboveKeyboard(scroller, revealAboveKeyboard);
  const keepsAbove = revealAboveKeyboard !== undefined;
  const { fade, handlers } = useScrollFade(
    {
      // A line that appears under the last field, such as «Código de
      // Lucía», grows the content after the keyboard is up.
      onLayout: keepsAbove ? above.onLayout : revealEndWithKeyboard ? revealEnd : undefined,
      onScroll: keepsAbove ? above.onScroll : band ? onScroll : undefined,
      scrollEventThrottle: band || keepsAbove ? 16 : undefined,
    },
    fades && !band,
  );

  useEffect(() => {
    if (revealTopOn !== null) scroller.current?.scrollTo({ animated: true, y: 0 });
  }, [revealTopOn, scroller]);
  // The flag may turn on while the keyboard is already up, as when «Crea tu
  // cuenta» moves from a field to its last one, the referral code (C01b3).
  useEffect(() => {
    reveal.current = revealEndWithKeyboard;
    if (revealEndWithKeyboard && keyboardUp.current) {
      scroller.current?.scrollToEnd({ animated: true });
    }
  }, [revealEndWithKeyboard, scroller]);

  useEffect(() => {
    const shown = Keyboard.addListener("keyboardDidShow", () => {
      keyboardUp.current = true;
      if (reveal.current) scroller.current?.scrollToEnd({ animated: true });
    });
    const hidden = Keyboard.addListener("keyboardDidHide", () => {
      keyboardUp.current = false;
    });
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, [scroller]);

  return (
    <KeyboardAvoidingView
      behavior="padding"
      keyboardVerticalOffset={keyboardVerticalOffset}
      style={reachFoot ? foot.style : [{ flex: 1 }, style]}
      testID={testID}
    >
      <ScrollView
        contentContainerStyle={
          reachFoot
            ? foot.contentContainerStyle
            : band
              ? [bleed.contentContainerStyle, contentContainerStyle]
              : contentContainerStyle
        }
        keyboardDismissMode={keyboardDismissMode}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={
          keepsAbove ? above.onContentSizeChange : revealEndWithKeyboard ? revealEnd : undefined
        }
        {...handlers}
        onFocus={keepsAbove ? above.onFocus : undefined}
        ref={scroller}
        scrollIndicatorInsets={reachFoot ? foot.scrollIndicatorInsets : undefined}
        testID={testID === undefined ? undefined : `${testID}-scroll`}
        style={band ? bleed.style : undefined}
      >
        {children}
      </ScrollView>
      {fade}
      {band ? <StatusVeil visible={scrolled} /> : null}
      {footer}
    </KeyboardAvoidingView>
  );
}
