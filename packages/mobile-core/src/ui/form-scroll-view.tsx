import {
  useEffect,
  useRef,
  useState,
  type PropsWithChildren,
  type ReactNode,
  type RefObject,
  useContext,
} from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  ScrollView,
  type StyleProp,
  type View,
  type ViewStyle,
} from "react-native";

import { MarkedFieldsContext, useRevealFirstError } from "./first-error";
import { useFootFade } from "./foot-fade";
import { useRevealAboveKeyboard } from "./keyboard-reveal";
import { scrollToTop, useEndOverNotice } from "./notice-room";
import { useRevealOpened } from "./reveal-opened";
import { ScreenFrameContext, StatusVeil, useBandScroll, useFootScroll } from "./screen";
import { useScrollFade } from "./scroll-fade";
import { spacing } from "./tokens";

/** Scrolls to the end of what the form draws, short of the room under it. */
function scrollToFormEnd(
  scroller: ScrollView | null,
  { content, viewport }: { content: number; viewport: number },
  room: number,
) {
  if (room === 0 || content === 0 || viewport === 0) {
    scroller?.scrollToEnd({ animated: true });
    return;
  }
  scroller?.scrollTo({ animated: true, y: Math.max(0, content - viewport - room) });
}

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
 * A form with no `footer` runs to the screen's foot (`useFootScroll`), under
 * the floating bar on a tab screen; a pinned footer keeps it above.
 */
export function FormScrollView({
  band = false,
  children,
  contentContainerStyle,
  fade: fades = true,
  footer,
  footFade = false,
  footScroll = true,
  keyboardDismissMode,
  keyboardVerticalOffset,
  noticeRoom = true,
  revealAboveKeyboard,
  revealEndWithKeyboard = false,
  revealErrorOn = 0,
  revealOpened,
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
  /** Fades the form's end over what is fixed under it while there is more below (follow-up 379). */
  footFade?: boolean;
  /** Off for a form whose wrapper reaches the foot itself (`useFootScroll`). */
  footScroll?: boolean;
  /** «on-drag» lets a long form put the keyboard away (tester BUG2, Reportar una falla). */
  keyboardDismissMode?: "interactive" | "none" | "on-drag";
  keyboardVerticalOffset?: number;
  /** Off for a form that gives a notice no room at its end: its actions stand pinned under it. */
  noticeRoom?: boolean;
  /** What must show whole above the open keyboard: the sign-in's button (owner, 2026-12-22). */
  revealAboveKeyboard?: RefObject<View | null>;
  revealEndWithKeyboard?: boolean;
  /**
   * Counts the saves with a field missing or refused: on each one the form
   * goes to its first field in red (`useRevealFirstError`).
   */
  revealErrorOn?: number;
  /** A block that just opened: the form scrolls down just enough to show it (12A). */
  revealOpened?: RefObject<View | null>;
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
  const opened = useRevealOpened(scroller, revealOpened);
  // Rule 4 (audit row 16): once the band has scrolled, veil the status bar.
  const [scrolled, setScrolled] = useState(false);
  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    opened.onScroll(event);
    if (!band) return;
    const moved = event.nativeEvent.contentOffset.y > 0;
    if (moved !== scrolled) setScrolled(moved);
  };
  const reveal = useRef(revealEndWithKeyboard);
  // On a task the content ends with the room of the phone's bottom edge, which
  // the keyboard covers: its end is what stands over that room.
  const frame = useContext(ScreenFrameContext);
  const taskRoom = useRef(0);
  const sizes = useRef({ content: 0, viewport: 0 });
  useEffect(() => {
    taskRoom.current = footer === undefined ? (frame?.taskBottom ?? 0) : 0;
  });
  const revealEnd = () => {
    if (reveal.current && keyboardUp.current)
      scrollToFormEnd(scroller.current, sizes.current, taskRoom.current);
  };

  const errors = useRevealFirstError(scroller, revealErrorOn, {
    bottom: spacing.lg + (footer === undefined ? (frame?.taskBottom ?? 0) : 0),
    // The errors grow the content before the last field loses the focus.
    onLeave: () => {
      reveal.current = false;
    },
    // Clear of the fixed title, or of the status bar a band scrolls under.
    top: spacing.xxl + (band ? bleed.refreshOffset : 0),
  });
  const above = useRevealAboveKeyboard(scroller, revealAboveKeyboard);
  const keepsAbove = revealAboveKeyboard !== undefined;
  const { fade, handlers } = useScrollFade(
    {
      // A line that appears under the last field, such as «Código de
      // Lucía», grows the content after the keyboard is up.
      onLayout: (event: LayoutChangeEvent) => {
        errors.onLayout(event);
        if (keepsAbove) return above.onLayout(event);
        sizes.current.viewport = event.nativeEvent.layout.height;
        revealEnd();
      },
      onScroll: (event) => {
        errors.onScroll(event);
        if (keepsAbove) above.onScroll(event);
        else onScroll(event);
      },
      scrollEventThrottle: 16,
    },
    fades && !band,
  );
  const end = useFootFade(
    {
      ...handlers,
      onContentSizeChange: keepsAbove
        ? above.onContentSizeChange
        : (_width, height) => {
            sizes.current.content = height;
            revealEnd();
            opened.onContentSizeChange(sizes.current.viewport);
          },
    },
    { enabled: footFade },
  );

  const overNotice = useEndOverNotice(scroller, end.handlers, noticeRoom && footer === undefined);

  useEffect(() => {
    if (revealTopOn !== null) scrollToTop(scroller.current, { animated: true });
  }, [revealTopOn, scroller]);
  // The flag may turn on while the keyboard is already up, as when «Crea tu
  // cuenta» moves from a field to its last one, the referral code (C01b3).
  useEffect(() => {
    reveal.current = revealEndWithKeyboard;
    if (revealEndWithKeyboard && keyboardUp.current)
      scrollToFormEnd(scroller.current, sizes.current, taskRoom.current);
  }, [revealEndWithKeyboard, scroller]);

  useEffect(() => {
    const shown = Keyboard.addListener("keyboardDidShow", () => {
      keyboardUp.current = true;
      if (reveal.current) scrollToFormEnd(scroller.current, sizes.current, taskRoom.current);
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
        {...overNotice}
        onFocus={keepsAbove ? above.onFocus : undefined}
        ref={scroller}
        showsVerticalScrollIndicator={false}
        testID={testID === undefined ? undefined : `${testID}-scroll`}
        style={band ? bleed.style : undefined}
      >
        <MarkedFieldsContext value={errors.fields}>{children}</MarkedFieldsContext>
      </ScrollView>
      {fade}
      {end.fade}
      {band ? <StatusVeil visible={scrolled} /> : null}
      {footer}
    </KeyboardAvoidingView>
  );
}
