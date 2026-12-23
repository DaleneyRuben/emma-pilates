import { FormScrollView, useFootScroll, useScrollFade } from "@pilates/mobile-core";
import type { ComponentProps, Ref } from "react";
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
 */
export function FootColumnScrollView({
  contentContainerStyle,
  scrollIndicatorInsets,
  ...props
}: ScrollViewProps & { ref?: Ref<ScrollView> }) {
  const foot = useFootScroll({ contentContainerStyle });
  const { fade, handlers } = useScrollFade(props);
  return (
    <>
      <ScrollView
        {...props}
        {...handlers}
        contentContainerStyle={foot.contentContainerStyle}
        scrollIndicatorInsets={scrollIndicatorInsets ?? foot.scrollIndicatorInsets}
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
 */
export function ClippedFormScrollView({
  contentContainerStyle = bodyScroll.content,
  foot: reaches = "clip",
  ...props
}: Omit<ComponentProps<typeof FormScrollView>, "footer" | "footScroll"> & {
  foot?: "clip" | "column" | "pinned";
}) {
  const foot = useFootScroll({ contentContainerStyle, style: bodyScroll.clip });
  return (
    <View style={reaches === "clip" ? foot.style : bodyScroll.clip}>
      <FormScrollView
        {...props}
        contentContainerStyle={
          reaches === "pinned" ? contentContainerStyle : foot.contentContainerStyle
        }
        footScroll={false}
      />
    </View>
  );
}
