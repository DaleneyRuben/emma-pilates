import {
  FormScrollView,
  useEndOverNotice,
  useFootScroll,
  useScrollFade,
} from "@pilates/mobile-core";
import { type ComponentProps, type Ref, useImperativeHandle, useRef, useState } from "react";
import { ScrollView, type ScrollViewProps, View, type ViewProps } from "react-native";

import { bodyScroll } from "./card-pieces";

/**
 * The view that ends a tab screen around its scroll views: it, not the scroll
 * inside it, runs to the foot under the floating bar (`useFootScroll`), so
 * nothing cuts the scroll there. Render it inside the `Screen`, and its
 * scroll views as `FootColumnScrollView`.
 */
export function FootColumn({ style, ...props }: ViewProps) {
  const foot = useFootScroll({ style });
  return <View {...props} style={foot.style} />;
}

/**
 * A scroll view inside a `FootColumn`: its content ends with the bar's room so
 * its last row scrolls clear of the bar; the column reaches the foot for it.
 * A notice over its end moves it up, as in `FootScrollView` (STA-036).
 */
export function FootColumnScrollView({
  contentContainerStyle,
  ref,
  ...props
}: ScrollViewProps & { ref?: Ref<ScrollView> }) {
  const foot = useFootScroll({ contentContainerStyle });
  const scroller = useRef<ScrollView>(null);
  useImperativeHandle(ref, () => scroller.current as ScrollView, []);
  const { fade, handlers } = useScrollFade(props);
  const end = useEndOverNotice(scroller, { ...props, ...handlers });
  return (
    <>
      <ScrollView
        showsVerticalScrollIndicator={false}
        {...props}
        {...end}
        contentContainerStyle={foot.contentContainerStyle}
        ref={scroller}
      />
      {fade}
    </>
  );
}

/**
 * A form under a fixed band, clipped there (`bodyScroll.clip`): the clip runs
 * to the foot under the floating bar, not the form inside it, which the clip
 * would cut there. Beside a list on the iPad (Pagos, Comentarios, Facturas) or
 * on a tab's root (Caja). Its actions end the content: a pinned footer would
 * sit under the bar.
 *
 * `foot` says who reaches the foot: the clip itself; the `FootColumn` around
 * it, when it stands in one; or nobody, over actions pinned at a task's foot.
 *
 * The keyboard's room is measured from where the clip stands in the window:
 * from its parent it would fall short by the band over it, and on the iPhone
 * the form's end would stay behind the keyboard (audit 5-09).
 */
export function ClippedFormScrollView({
  contentContainerStyle = bodyScroll.content,
  foot: reaches = "clip",
  keyboardVerticalOffset,
  ...props
}: Omit<ComponentProps<typeof FormScrollView>, "footer" | "footScroll"> & {
  foot?: "clip" | "column" | "pinned";
}) {
  const foot = useFootScroll({ contentContainerStyle, style: bodyScroll.clip });
  const clip = useRef<View>(null);
  const [top, setTop] = useState(0);
  return (
    <View
      onLayout={() => clip.current?.measureInWindow((_x, y) => setTop(y))}
      ref={clip}
      style={reaches === "clip" ? foot.style : bodyScroll.clip}
      testID={props.testID === undefined ? undefined : `${props.testID}-clip`}
    >
      <FormScrollView
        {...props}
        contentContainerStyle={
          reaches === "pinned" ? contentContainerStyle : foot.contentContainerStyle
        }
        footScroll={false}
        keyboardVerticalOffset={keyboardVerticalOffset ?? top}
        noticeRoom={reaches !== "pinned"}
      />
    </View>
  );
}
