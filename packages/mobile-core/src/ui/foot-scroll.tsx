import type { Ref } from "react";
import { ScrollView, type ScrollViewProps } from "react-native";

import { useFootScroll } from "./screen";
import { useScrollFade } from "./scroll-fade";
import { useScrollBar } from "./tablet-layout";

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
  scrollIndicatorInsets,
  style,
  ...props
}: ScrollViewProps & { fade?: boolean; ref?: Ref<ScrollView> }) {
  const foot = useFootScroll({ contentContainerStyle, style });
  const { fade, handlers } = useScrollFade(props, fades);
  const scrollBar = useScrollBar();
  return (
    <>
      <ScrollView
        showsVerticalScrollIndicator={scrollBar}
        {...props}
        {...handlers}
        contentContainerStyle={foot.contentContainerStyle}
        scrollIndicatorInsets={scrollIndicatorInsets ?? foot.scrollIndicatorInsets}
        style={foot.style}
      />
      {fade}
    </>
  );
}
