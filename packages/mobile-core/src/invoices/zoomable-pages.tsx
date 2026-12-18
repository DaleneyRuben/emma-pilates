import { useEffect, useState, type ReactNode } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { runOnJS, useAnimatedStyle, useSharedValue } from "react-native-reanimated";

import {
  clampShift,
  clampZoom,
  maxZoom,
  minZoom,
  pagesInView,
  type PagesView,
  zoomAround,
} from "./zoom-math";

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

const doubleTapZoom = 2;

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
 * Final round 2, 11.5: the pages are the column's width and the native zoom
 * centres them while narrower than the view, so a zoomed page never shows
 * the gutter beside it and moves only to its own edges.
 */
function NativeZoom({ children, column, contentContainerStyle, gutter, onView }: PagesProps) {
  return (
    <View style={styles.viewport} testID="pdf-invoice-viewport">
      <ScrollView
        centerContent
        contentContainerStyle={[
          contentContainerStyle,
          // flexGrow: at least the view's height, so centerContent centres the
          // pages only across, never a single page down the middle.
          column === undefined ? { paddingHorizontal: gutter } : { flexGrow: 1, width: column },
        ]}
        maximumZoomScale={maxZoom}
        minimumZoomScale={minZoom}
        onScroll={({ nativeEvent }) => {
          // 1.B: a zoomed offset is in zoomed points.
          const zoom = nativeEvent.zoomScale ?? minZoom;
          onView({
            top: nativeEvent.contentOffset.y / zoom,
            height: nativeEvent.layoutMeasurement.height / zoom,
          });
        }}
        scrollEventThrottle={64}
        testID="pdf-invoice-pages"
      >
        {children}
      </ScrollView>
    </View>
  );
}

function AndroidZoomablePages({ children, contentContainerStyle, gutter, onView }: PagesProps) {
  const [zoomed, setZoomed] = useState(false);
  // Second review of PR #458: a pinch from 1× stops the pages' scroll too, or
  // the leading finger would scroll them under the zoom.
  const [pinchingPages, setPinchingPages] = useState(false);
  const scale = useSharedValue(minZoom);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const size = useSharedValue({ height: 0, width: 0 });
  // Final round 2, 11.5: the page is narrower than the viewport by the
  // gutters; it moves only to its own edges.
  const side = useSharedValue(gutter);
  useEffect(() => {
    side.value = gutter;
  }, [gutter, side]);
  const pageWidth = () => {
    "worklet";
    return Math.max(0, size.value.width - 2 * side.value);
  };
  // Each gesture keeps its own start (review of PR #458): the drag starting
  // in the middle of a pinch must not move the pinch's reference.
  const pinchStart = useSharedValue({ focalX: 0, focalY: 0, scale: minZoom, x: 0, y: 0 });
  const panStart = useSharedValue({ x: 0, y: 0 });
  // The drag's last vertical translation: what goes past the zoomed view's
  // edge scrolls the pages on.
  const lastDragY = useSharedValue(0);
  const pinching = useSharedValue(false);
  // Held as state, not a ref: the gestures built here call it later.
  const [pagesView, setPagesView] = useState<ScrollView | null>(null);
  const scrollPagesTo = (offset: number) => {
    pagesView?.scrollTo({ animated: false, y: offset });
  };
  const scrolled = useSharedValue(0);
  const contentHeight = useSharedValue(0);

  const report = () => {
    "worklet";
    runOnJS(onView)(pagesInView(scrolled.value, scale.value, y.value, size.value.height));
  };

  const settle = () => {
    "worklet";
    runOnJS(setZoomed)(scale.value > minZoom);
    report();
  };

  // Scrolls the pages by `by` of their own points, never past either end.
  const scrollPages = (by: number) => {
    "worklet";
    const end = Math.max(0, contentHeight.value - size.value.height);
    const next = Math.min(end, Math.max(0, scrolled.value + by));
    if (next === scrolled.value) return;
    scrolled.value = next;
    runOnJS(scrollPagesTo)(next);
  };

  const fromCentre = (focalX: number, focalY: number) => {
    "worklet";
    return { fx: focalX - size.value.width / 2, fy: focalY - size.value.height / 2 };
  };

  const beginPinch = (focalX: number, focalY: number) => {
    "worklet";
    const { fx, fy } = fromCentre(focalX, focalY);
    pinchStart.value = { focalX: fx, focalY: fy, scale: scale.value, x: x.value, y: y.value };
  };

  // The point under the fingers at the start stays under them as they zoom and move.
  const pinchTo = (next: number, focalX: number, focalY: number) => {
    "worklet";
    const from = pinchStart.value;
    const { fx, fy } = fromCentre(focalX, focalY);
    const target = clampZoom(next);
    x.value = clampShift(
      zoomAround(from.x, from.scale, from.focalX, target) + fx - from.focalX,
      target,
      size.value.width,
      pageWidth(),
    );
    y.value = clampShift(
      zoomAround(from.y, from.scale, from.focalY, target) + fy - from.focalY,
      target,
      size.value.height,
    );
    scale.value = target;
  };

  const pages = Gesture.Native();

  const pinch = Gesture.Pinch()
    .withTestId("pdf-invoice-pinch")
    .simultaneousWithExternalGesture(pages)
    .onStart((event) => {
      pinching.value = true;
      runOnJS(setPinchingPages)(true);
      beginPinch(event.focalX, event.focalY);
    })
    .onUpdate((event) => {
      pinchTo(pinchStart.value.scale * event.scale, event.focalX, event.focalY);
    })
    .onFinalize(() => {
      pinching.value = false;
      runOnJS(setPinchingPages)(false);
      settle();
    });

  const pan = Gesture.Pan()
    .withTestId("pdf-invoice-pan")
    .enabled(zoomed)
    .averageTouches(true)
    .onStart(() => {
      panStart.value = { x: x.value, y: y.value };
      lastDragY.value = 0;
    })
    .onUpdate((event) => {
      const moved = event.translationY - lastDragY.value;
      lastDragY.value = event.translationY;
      if (pinching.value) {
        // The pinch moves the page; once a finger lifts, the drag goes on from here.
        panStart.value = { x: x.value - event.translationX, y: y.value - event.translationY };
        return;
      }
      x.value = clampShift(
        panStart.value.x + event.translationX,
        scale.value,
        size.value.width,
        pageWidth(),
      );
      const wanted = y.value + moved;
      y.value = clampShift(wanted, scale.value, size.value.height);
      // 1.A: past the edge the drag scrolls the pages, at the zoom's pace.
      scrollPages((y.value - wanted) / scale.value);
      report();
    });

  const doubleTap = Gesture.Tap()
    .withTestId("pdf-invoice-double-tap")
    .numberOfTaps(2)
    // Final round 2, finding 6: two quick swipes are no double tap; a real
    // one's second tap lands within a fingertip of the first.
    .maxDistance(40)
    .onEnd((event) => {
      if (scale.value > minZoom) {
        scale.value = minZoom;
        x.value = 0;
        y.value = 0;
      } else {
        beginPinch(event.x, event.y);
        // 11.5: at least 2×, and as far as the page reaching both sides.
        const page = pageWidth();
        pinchTo(
          page > 0 ? Math.max(doubleTapZoom, size.value.width / page) : doubleTapZoom,
          event.x,
          event.y,
        );
      }
      settle();
    });

  const zoomStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value }, { scale: scale.value }],
  }));

  return (
    <GestureDetector gesture={Gesture.Race(doubleTap, Gesture.Simultaneous(pinch, pan))}>
      <View
        collapsable={false}
        onLayout={(event) => {
          const { height, width } = event.nativeEvent.layout;
          size.value = { height, width };
        }}
        style={styles.viewport}
        testID="pdf-invoice-viewport"
      >
        <Animated.View style={[styles.zoom, zoomStyle]} testID="pdf-invoice-zoom">
          {/* The pages' own scroll runs beside the pinch, so a pinch that
              starts with one finger moving still zooms. */}
          <GestureDetector gesture={pages}>
            <ScrollView
              contentContainerStyle={[contentContainerStyle, { paddingHorizontal: gutter }]}
              onContentSizeChange={(_, height) => {
                contentHeight.value = height;
              }}
              onScroll={({ nativeEvent }) => {
                scrolled.value = nativeEvent.contentOffset.y;
                onView(
                  pagesInView(
                    nativeEvent.contentOffset.y,
                    scale.value,
                    y.value,
                    nativeEvent.layoutMeasurement.height,
                  ),
                );
              }}
              ref={setPagesView}
              scrollEnabled={!zoomed && !pinchingPages}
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
