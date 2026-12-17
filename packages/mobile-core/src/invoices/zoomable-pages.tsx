import { useState, type ReactNode } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { runOnJS, useAnimatedStyle, useSharedValue } from "react-native-reanimated";

import { clampShift, clampZoom, maxZoom, minZoom, zoomAround } from "./zoom-math";

type PagesProps = {
  children: ReactNode;
  contentContainerStyle: StyleProp<ViewStyle>;
  onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
};

const doubleTapZoom = 2;

/**
 * AFT-014: the viewer's pages, zoomable with a pinch. iOS keeps the
 * ScrollView's own zoom; Android has none, so there a pinch scales the
 * viewport, a drag moves the zoomed page within its edges, and a double tap
 * zooms in where it lands or back out. The pages hold still while zoomed:
 * zoom out to scroll to another page.
 */
export function ZoomablePages(props: PagesProps) {
  return Platform.OS === "android" ? (
    <AndroidZoomablePages {...props} />
  ) : (
    <NativeZoom {...props} />
  );
}

function NativeZoom({ children, contentContainerStyle, onScroll }: PagesProps) {
  return (
    <View style={styles.viewport} testID="pdf-invoice-viewport">
      <ScrollView
        contentContainerStyle={contentContainerStyle}
        maximumZoomScale={maxZoom}
        minimumZoomScale={minZoom}
        onScroll={onScroll}
        scrollEventThrottle={64}
        testID="pdf-invoice-pages"
      >
        {children}
      </ScrollView>
    </View>
  );
}

function AndroidZoomablePages({ children, contentContainerStyle, onScroll }: PagesProps) {
  const [zoomed, setZoomed] = useState(false);
  // Second review of PR #458: a pinch from 1× stops the pages' scroll too, or
  // the leading finger would scroll them under the zoom.
  const [pinchingPages, setPinchingPages] = useState(false);
  const scale = useSharedValue(minZoom);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const size = useSharedValue({ height: 0, width: 0 });
  // Each gesture keeps its own start (review of PR #458): the drag starting
  // in the middle of a pinch must not move the pinch's reference.
  const pinchStart = useSharedValue({ focalX: 0, focalY: 0, scale: minZoom, x: 0, y: 0 });
  const panStart = useSharedValue({ x: 0, y: 0 });
  const pinching = useSharedValue(false);

  const settle = () => {
    "worklet";
    runOnJS(setZoomed)(scale.value > minZoom);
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
    })
    .onUpdate((event) => {
      if (pinching.value) {
        // The pinch moves the page; once a finger lifts, the drag goes on from here.
        panStart.value = { x: x.value - event.translationX, y: y.value - event.translationY };
        return;
      }
      x.value = clampShift(panStart.value.x + event.translationX, scale.value, size.value.width);
      y.value = clampShift(panStart.value.y + event.translationY, scale.value, size.value.height);
    });

  const doubleTap = Gesture.Tap()
    .withTestId("pdf-invoice-double-tap")
    .numberOfTaps(2)
    .onEnd((event) => {
      if (scale.value > minZoom) {
        scale.value = minZoom;
        x.value = 0;
        y.value = 0;
      } else {
        beginPinch(event.x, event.y);
        pinchTo(doubleTapZoom, event.x, event.y);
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
              contentContainerStyle={contentContainerStyle}
              onScroll={onScroll}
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
