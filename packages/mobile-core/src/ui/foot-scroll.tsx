import type { Ref } from "react";
import {
  type DefaultSectionT,
  FlatList,
  type FlatListProps,
  ScrollView,
  type ScrollViewProps,
  SectionList,
  type SectionListProps,
} from "react-native";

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

/** `FootScrollView` for a list. */
export function FootFlatList<Item>({
  contentContainerStyle,
  scrollIndicatorInsets,
  style,
  ...props
}: FlatListProps<Item> & { ref?: Ref<FlatList<Item>> }) {
  const foot = useFootScroll({ contentContainerStyle, style });
  return (
    <FlatList
      {...props}
      contentContainerStyle={foot.contentContainerStyle}
      scrollIndicatorInsets={scrollIndicatorInsets ?? foot.scrollIndicatorInsets}
      style={foot.style}
    />
  );
}

/** `FootScrollView` for a list in sections. */
export function FootSectionList<Item, Section extends DefaultSectionT = DefaultSectionT>({
  contentContainerStyle,
  scrollIndicatorInsets,
  style,
  ...props
}: SectionListProps<Item, Section> & { ref?: Ref<SectionList<Item, Section>> }) {
  const foot = useFootScroll({ contentContainerStyle, style });
  return (
    <SectionList
      {...props}
      contentContainerStyle={foot.contentContainerStyle}
      scrollIndicatorInsets={scrollIndicatorInsets ?? foot.scrollIndicatorInsets}
      style={foot.style}
    />
  );
}
