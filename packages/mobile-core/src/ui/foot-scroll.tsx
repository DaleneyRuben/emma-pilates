import type { Ref } from "react";
import { ScrollView, type ScrollViewProps } from "react-native";

import { useFootScroll } from "./screen";

/**
 * The scroll view that ends a tab screen, running to its foot under the
 * floating bar (`useFootScroll`). A screen renders it inside its `Screen`, so
 * it reads the screen's room from there; elsewhere it is a plain scroll view.
 */
export function FootScrollView({
  contentContainerStyle,
  scrollIndicatorInsets,
  style,
  ...props
}: ScrollViewProps & { ref?: Ref<ScrollView> }) {
  const foot = useFootScroll({ contentContainerStyle, style });
  return (
    <ScrollView
      {...props}
      contentContainerStyle={foot.contentContainerStyle}
      scrollIndicatorInsets={scrollIndicatorInsets ?? foot.scrollIndicatorInsets}
      style={foot.style}
    />
  );
}
