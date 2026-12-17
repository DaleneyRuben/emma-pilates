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
import {
  Gesture,
  GestureDetector,
  ScrollView as GestureScrollView,
} from "react-native-gesture-handler";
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
  const scale = useSharedValue(minZoom);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const start = useSharedValue({ scale: minZoom, x: 0, y: 0 });
  const size = useSharedValue({ height: 0, width: 0 });

  const settle = () => {
    "worklet";
    runOnJS(setZoomed)(scale.value > minZoom);
  };

  const zoomTo = (next: number, focalX: number, focalY: number) => {
    "worklet";
    const fx = focalX - size.value.width / 2;
    const fy = focalY - size.value.height / 2;
    const target = clampZoom(next);
    x.value = clampShift(
      zoomAround(start.value.x, start.value.scale, fx, target),
      target,
      size.value.width,
    );
    y.value = clampShift(
      zoomAround(start.value.y, start.value.scale, fy, target),
      target,
      size.value.height,
    );
    scale.value = target;
  };

  const remember = () => {
    "worklet";
    start.value = { scale: scale.value, x: x.value, y: y.value };
  };

  const pinch = Gesture.Pinch()
    .withTestId("pdf-invoice-pinch")
    .onStart(remember)
    .onUpdate((event) => {
      zoomTo(start.value.scale * event.scale, event.focalX, event.focalY);
    })
    .onEnd(settle);

  const pan = Gesture.Pan()
    .withTestId("pdf-invoice-pan")
    .enabled(zoomed)
    .averageTouches(true)
    .onStart(remember)
    .onUpdate((event) => {
      x.value = clampShift(start.value.x + event.translationX, scale.value, size.value.width);
      y.value = clampShift(start.value.y + event.translationY, scale.value, size.value.height);
    });

  const doubleTap = Gesture.Tap()
    .withTestId("pdf-invoice-double-tap")
    .numberOfTaps(2)
    .onEnd((event) => {
      remember();
      if (scale.value > minZoom) {
        scale.value = minZoom;
        x.value = 0;
        y.value = 0;
      } else {
        zoomTo(doubleTapZoom, event.x, event.y);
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
          <GestureScrollView
            contentContainerStyle={contentContainerStyle}
            onScroll={onScroll}
            scrollEnabled={!zoomed}
            scrollEventThrottle={64}
            testID="pdf-invoice-pages"
          >
            {children}
          </GestureScrollView>
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  viewport: { flex: 1, overflow: "hidden" },
  zoom: { flex: 1 },
});
