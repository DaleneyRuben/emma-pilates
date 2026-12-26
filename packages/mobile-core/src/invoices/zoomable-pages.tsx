import { useState, type ReactNode } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { runOnJS, useSharedValue } from "react-native-reanimated";

import { useZoom } from "../ui/use-zoom";
import { maxZoom, minZoom, pagesInView, type PagesView } from "../ui/zoom-math";

type PagesProps = {
  children: ReactNode;
  /** The frame's column, the pages' width at 1×. */
  column?: number;
  contentContainerStyle: StyleProp<ViewStyle>;
  /** How far the viewport reaches past the column on each side. */
  gutter: number;
  /** The part of the pages in view, at 1×, whatever the zoom (the «N de M»). */
  onView: (view: PagesView) => void;
};

/**
 * AFT-014: the viewer's pages, zoomable with a pinch. iOS keeps the
 * ScrollView's own zoom; Android has none, so there a pinch scales the
 * viewport, a drag moves the zoomed page within its edges, and a double tap
 * zooms in where it lands or back out. The pages' own scroll holds still
 * while zoomed; a drag past the zoomed view's edge scrolls them on instead,
 * so every page stays in reach (partial round of PR #458, 1.A).
 */
export function ZoomablePages(props: PagesProps) {
  return Platform.OS === "android" ? (
    <AndroidZoomablePages {...props} />
  ) : (
    <NativeZoom {...props} />
  );
}

/**
 * Final round 2, 11.5: the pages are the column's width, centred while
 * narrower than the view, so a zoomed page never shows the gutter beside it
 * and moves only to its own edges.
 *
 * Never with `centerContent`: iOS hands a closed scroll view to the next
 * screen, and React Native (0.86) leaves that centring's side inset on it, so
 * a sheet opened after an invoice stood 16 pt to the right, cut at its edge
 * (owner's iPhone, 2026-12-26). An inset given as a prop is cleared. It starts
 * at none and follows the layout, so one equal to the last invoice's applies.
 */
function NativeZoom({ children, column, contentContainerStyle, gutter, onView }: PagesProps) {
  const [view, setView] = useState({ width: 0, zoom: minZoom });
  const side = column === undefined ? 0 : sideOf(view.width, column * view.zoom);
  return (
    <View
      onLayout={({ nativeEvent }) => {
        const { width } = nativeEvent.layout;
        setView((known) => ({ ...known, width }));
      }}
      style={styles.viewport}
      testID="pdf-invoice-viewport"
    >
      <ScrollView
        contentInset={{ bottom: 0, left: side, right: side, top: 0 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          contentContainerStyle,
          column === undefined ? { paddingHorizontal: gutter } : { flexGrow: 1, width: column },
        ]}
        maximumZoomScale={maxZoom}
        minimumZoomScale={minZoom}
        onScroll={({ nativeEvent }) => {
          // 1.B: a zoomed offset is in zoomed points.
          const zoom = nativeEvent.zoomScale ?? minZoom;
          if (column !== undefined) {
            // Only while the pages are narrower than the view does it move them.
            setView((known) =>
              sideOf(known.width, column * known.zoom) === sideOf(known.width, column * zoom)
                ? known
                : { ...known, zoom },
            );
          }
          onView({
            top: nativeEvent.contentOffset.y / zoom,
            height: nativeEvent.layoutMeasurement.height / zoom,
          });
        }}
        scrollEventThrottle={16}
        testID="pdf-invoice-pages"
      >
        {children}
      </ScrollView>
    </View>
  );
}

/** What is left on each side of pages narrower than the view. */
const sideOf = (view: number, pages: number) => Math.max(0, (view - pages) / 2);

function AndroidZoomablePages({ children, contentContainerStyle, gutter, onView }: PagesProps) {
  // Held as state, not a ref: the gestures built here call it later.
  const [pagesView, setPagesView] = useState<ScrollView | null>(null);
  const scrollPagesTo = (offset: number) => {
    pagesView?.scrollTo({ animated: false, y: offset });
  };
  const scrolled = useSharedValue(0);
  const contentHeight = useSharedValue(0);
  // The pages' own scroll runs beside the pinch, so a pinch that starts with
  // one finger moving still zooms.
  const pages = Gesture.Native();

  const zoom = useZoom({
    gutter,
    // Scrolls the pages by `by` of their own points, never past either end.
    onOverflowY: (by, view) => {
      "worklet";
      const end = Math.max(0, contentHeight.value - view.height);
      const next = Math.min(end, Math.max(0, scrolled.value + by));
      if (next === scrolled.value) return;
      scrolled.value = next;
      runOnJS(scrollPagesTo)(next);
    },
    onMove: (view) => {
      "worklet";
      runOnJS(onView)(pagesInView(scrolled.value, view.scale, view.y, view.height));
    },
    simultaneousWith: pages,
    testID: "pdf-invoice",
  });

  return (
    <GestureDetector gesture={zoom.gesture}>
      <View
        collapsable={false}
        onLayout={zoom.onLayout}
        style={styles.viewport}
        testID="pdf-invoice-viewport"
      >
        <Animated.View style={[styles.zoom, zoom.style]} testID="pdf-invoice-zoom">
          <GestureDetector gesture={pages}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={[contentContainerStyle, { paddingHorizontal: gutter }]}
              onContentSizeChange={(_, height) => {
                contentHeight.value = height;
              }}
              onScroll={({ nativeEvent }) => {
                scrolled.value = nativeEvent.contentOffset.y;
                onView(
                  pagesInView(
                    nativeEvent.contentOffset.y,
                    zoom.scale.value,
                    zoom.y.value,
                    nativeEvent.layoutMeasurement.height,
                  ),
                );
              }}
              ref={setPagesView}
              scrollEnabled={!zoom.zoomed && !zoom.pinching}
              scrollEventThrottle={64}
              testID="pdf-invoice-pages"
            >
              {children}
            </ScrollView>
          </GestureDetector>
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  viewport: { flex: 1, overflow: "hidden" },
  zoom: { flex: 1 },
});
