import { type Ref, useImperativeHandle, useRef } from "react";
import { ScrollView, type ScrollViewProps } from "react-native";

import { useEndOverNotice } from "./notice-room";
import { useFootScroll } from "./screen";
import { useScrollFade } from "./scroll-fade";

/**
 * The scroll view that ends a screen, running to its foot, under the
 * floating bar on a tab screen (`useFootScroll`). A screen renders it inside its `Screen`, so
 * it reads the screen's room from there; elsewhere it is a plain scroll view.
 * Its content fades out under the fixed title over it (`useScrollFade`);
 * `fade={false}` where the title scrolls with the content.
 */
export function FootScrollView({
  contentContainerStyle,
  fade: fades = true,
  ref,
  style,
  ...props
}: ScrollViewProps & { fade?: boolean; ref?: Ref<ScrollView> }) {
  const foot = useFootScroll({ contentContainerStyle, style });
  const scroller = useRef<ScrollView>(null);
  useImperativeHandle(ref, () => scroller.current as ScrollView, []);
  const { fade, handlers } = useScrollFade(props, fades);
  const end = useEndOverNotice(scroller, { ...props, ...handlers });
  return (
    <>
      <ScrollView
        showsVerticalScrollIndicator={false}
        {...props}
        {...end}
        contentContainerStyle={foot.contentContainerStyle}
        ref={scroller}
        style={foot.style}
      />
      {fade}
    </>
  );
}
