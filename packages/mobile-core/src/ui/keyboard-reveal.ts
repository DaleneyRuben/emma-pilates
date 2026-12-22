import { type RefObject, useCallback, useEffect, useRef } from "react";
import {
  Keyboard,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollView,
  TextInput,
  type View,
} from "react-native";

import { spacing } from "./tokens";

/** The room kept over a focused field: its label's line. */
const labelRoom = spacing.xxl;

/**
 * Keeps `targetRef`, such as a form's button, whole above the open keyboard:
 * when the keyboard shows, when the room it leaves changes, when another field
 * takes the focus and when the content grows, as with a notice over the fields.
 * It only scrolls down, only as far as needed, and never takes the focused
 * field out of view. Give the returned handlers to the scroll view.
 */
export function useRevealAboveKeyboard(
  scrollerRef: RefObject<ScrollView | null>,
  targetRef: RefObject<View | null> | undefined,
) {
  const keyboardUp = useRef(false);
  const height = useRef(0);
  const offset = useRef(0);

  const scrollToTarget = useCallback(() => {
    const view = scrollerRef.current;
    const frame = view?.getNativeScrollRef();
    const button = targetRef?.current;
    if (!keyboardUp.current || height.current === 0 || !view || !frame || !button) return;
    const scrollDownTo = (y: number) => {
      if (y > offset.current) view.scrollTo({ animated: true, y });
    };
    // Measured in the content's own coordinates: React Native leaves the
    // scroll out of `measureLayout`.
    button.measureLayout(frame, (_x, y, _width, buttonHeight) => {
      const shown = y + buttonHeight + spacing.md - height.current;
      const field = TextInput.State.currentlyFocusedInput();
      if (!field) return scrollDownTo(shown);
      field.measureLayout(
        frame,
        (_fieldX, fieldY) => scrollDownTo(Math.min(shown, fieldY - labelRoom)),
        () => scrollDownTo(shown),
      );
    });
  }, [scrollerRef, targetRef]);
  // A frame later: Android scrolls to the focused field as the form shrinks,
  // and would leave the button covered if it went last.
  const reveal = useCallback(() => {
    if (keyboardUp.current) requestAnimationFrame(scrollToTarget);
  }, [scrollToTarget]);

  useEffect(() => {
    if (targetRef === undefined) return undefined;
    const shown = Keyboard.addListener("keyboardDidShow", () => {
      keyboardUp.current = true;
      reveal();
    });
    const hidden = Keyboard.addListener("keyboardDidHide", () => {
      keyboardUp.current = false;
    });
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, [reveal, targetRef]);

  return {
    onContentSizeChange: reveal,
    /** A field's focus bubbles here: no keyboard event comes when it is already up. */
    onFocus: reveal,
    onLayout: (event: LayoutChangeEvent) => {
      height.current = event.nativeEvent.layout.height;
      reveal();
    },
    onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      offset.current = event.nativeEvent.contentOffset.y;
    },
  };
}
