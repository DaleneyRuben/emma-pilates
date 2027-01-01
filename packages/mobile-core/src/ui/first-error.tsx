import {
  createContext,
  type PropsWithChildren,
  type RefObject,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from "react";
import {
  AccessibilityInfo,
  Keyboard,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollView,
  type StyleProp,
  type TextInput,
  View,
  type ViewStyle,
} from "react-native";

type MarkedField = {
  block: RefObject<View | null>;
  input?: RefObject<TextInput | null>;
  message: string;
};

/** The fields in red of the form around; null outside a `FormScrollView`. */
export const MarkedFieldsContext = createContext<Set<MarkedField> | null>(null);

/**
 * Tells the form around that this field is in red while it has an `error`, so
 * a save can take her to the first one. Give the returned ref to the field's
 * whole block, label and sentence included, and `input` when it is typed in.
 */
export function useMarkedField(
  error: string | undefined,
  input?: RefObject<TextInput | null>,
): RefObject<View | null> {
  const fields = useContext(MarkedFieldsContext);
  const block = useRef<View>(null);
  useEffect(() => {
    if (fields === null || error === undefined) return undefined;
    const field: MarkedField = { block, input, message: error };
    fields.add(field);
    return () => {
      fields.delete(field);
    };
  }, [error, fields, input]);
  return block;
}

/** A field with no component of its own, such as a calendar's card. */
export function MarkedFieldBlock({
  children,
  error,
  style,
  testID,
}: PropsWithChildren<{ error?: string; style?: StyleProp<ViewStyle>; testID?: string }>) {
  const block = useMarkedField(error);
  return (
    <View collapsable={false} ref={block} style={style} testID={testID}>
      {children}
    </View>
  );
}

/** Longer than the keyboard's own animation, which moves the form's foot. */
const settled = 400;

type Box = { height: number; x: number; y: number };

/** Where a block stands in the scroll's content; null when it cannot be told. */
function measure(block: View, frame: Parameters<View["measureLayout"]>[0]): Promise<Box | null> {
  return new Promise((resolve) => {
    block.measureLayout(
      frame,
      (x, y, _width, height) => resolve({ height, x, y }),
      () => resolve(null),
    );
  });
}

/**
 * Takes her to the first field in red (owner, 2027-01-01: the forms have no
 * summary at the top). Each time `attempt` changes, the form scrolls just
 * enough to show that field whole, focuses it when it is typed in, and a
 * screen reader hears its sentence. Once the keyboard is up it looks again,
 * so the keyboard never covers the field. First is the highest on the screen,
 * whatever the order the fields were marked in. `onLeave` says it is leaving
 * the field she was typing in, whose own scrolling must not pull her back.
 */
export function useRevealFirstError(
  scrollerRef: RefObject<ScrollView | null>,
  attempt: number,
  { bottom, onLeave, top }: { bottom: number; onLeave: () => void; top: number },
) {
  const fields = useMemo(() => new Set<MarkedField>(), []);
  const offset = useRef(0);
  const viewport = useRef(0);
  const seen = useRef(attempt);
  /** The field it focused, until the keyboard goes. */
  const typing = useRef<MarkedField | null>(null);
  const leave = useRef(onLeave);
  useEffect(() => {
    leave.current = onLeave;
  });

  const show = useCallback(
    ({ height, y }: Box) => {
      const highest = Math.max(0, y - top);
      const lowest = y + height + bottom - viewport.current;
      if (viewport.current === 0 || highest < offset.current) {
        scrollerRef.current?.scrollTo({ animated: true, y: highest });
      } else if (lowest > offset.current) {
        scrollerRef.current?.scrollTo({ animated: true, y: Math.min(highest, lowest) });
      }
    },
    [bottom, scrollerRef, top],
  );

  useEffect(() => {
    if (attempt === seen.current) return;
    seen.current = attempt;
    const frame = scrollerRef.current?.getNativeScrollRef();
    if (!frame) return;
    const measured = [...fields].map(async (field) => {
      const box = field.block.current && (await measure(field.block.current, frame));
      return box ? [{ box, field }] : [];
    });
    void Promise.all(measured).then((found) => {
      const first = found.flat().sort((a, b) => a.box.y - b.box.y || a.box.x - b.box.x)[0];
      if (first === undefined) return;
      const input = first.field.input?.current;
      typing.current = input ? first.field : null;
      if (input?.isFocused() !== true) leave.current();
      show(first.box);
      if (input) input.focus();
      else Keyboard.dismiss();
      AccessibilityInfo.announceForAccessibilityWithOptions(first.field.message, { queue: true });
    });
  }, [attempt, fields, scrollerRef, show]);

  // A frame later: Android moves the form on its own as it shrinks.
  const look = useCallback(() => {
    requestAnimationFrame(() => {
      const block = typing.current?.block.current;
      const frame = scrollerRef.current?.getNativeScrollRef();
      if (!block || !frame || typing.current?.input?.current?.isFocused() !== true) return;
      void measure(block, frame).then((box) => {
        if (box !== null) show(box);
      });
    });
  }, [scrollerRef, show]);
  // And once all is still: on the iPhone the form's foot moves with the
  // keyboard, and a scroll that starts meanwhile can be lost (device round).
  const still = useRef<ReturnType<typeof setTimeout>>(undefined);
  const lookAgain = useCallback(() => {
    if (typing.current === null) return;
    look();
    clearTimeout(still.current);
    still.current = setTimeout(look, settled);
  }, [look]);
  useEffect(() => () => clearTimeout(still.current), []);

  useEffect(() => {
    const shown = Keyboard.addListener("keyboardDidShow", lookAgain);
    const hidden = Keyboard.addListener("keyboardDidHide", () => {
      typing.current = null;
    });
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, [lookAgain]);

  return {
    fields,
    onLayout: (event: LayoutChangeEvent) => {
      viewport.current = event.nativeEvent.layout.height;
      lookAgain();
    },
    onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      offset.current = event.nativeEvent.contentOffset.y;
    },
  };
}
