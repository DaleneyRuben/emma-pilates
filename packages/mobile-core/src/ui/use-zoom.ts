import { useEffect, useState } from "react";
import type { LayoutChangeEvent } from "react-native";
import { Gesture, type GestureType } from "react-native-gesture-handler";
import {
  runOnJS,
  runOnUI,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { clampShift, clampZoom, minZoom, zoomAround } from "./zoom-math";

const doubleTapZoom = 2;
/** A pinch let go under this springs back to 1× (owner, PR #458). */
const snapBelow = 1.05;
const snapMs = 150;
/** A double tap's second tap lands within a fingertip of the first; a swipe travels further. */
const doubleTapReach = 40;

/** The zoom, the vertical shift and the view's height, as a worklet reads them. */
export type ZoomState = { scale: number; y: number; height: number };

type ZoomOptions = {
  /** Gestures are `${testID}-pinch`, `-pan` and `-double-tap` under test. */
  testID: string;
  /** The content is narrower than the view by this on each side (the PDF column's gutter). */
  gutter?: number;
  /** The content's own width, where the view is wider than it; it wins over `gutter`. */
  contentWidth?: number;
  /** The content's own height, where the view is taller than it. */
  contentHeight?: number;
  /** A gesture inside the view that runs beside the pinch (the pages' own scroll). */
  simultaneousWith?: GestureType;
  /** Told when the zoom leaves 1× or comes back to it. */
  onZoomChange?: (zoomed: boolean) => void;
  /**
   * Worklet: a zoomed drag reached the top or bottom edge and wants `by` more
   * points of the content at 1× (the PDF pages scroll on).
   */
  onOverflowY?: (by: number, view: ZoomState) => void;
  /** Worklet: the zoom or the shift changed (the PDF viewer's «N de M»). */
  onMove?: (view: ZoomState) => void;
};

/**
 * The image and PDF zoom, the same on iOS and Android (AFT-014, Testeo 2): a
 * pinch zooms around the fingers up to 4×, a double tap zooms in or back to
 * 1×, and one finger moves a zoomed view only as far as the content's edges.
 * At 1× one finger is left to what lies under the view. Gesture handler and
 * Reanimated only: no native change.
 */
export function useZoom({
  contentHeight = 0,
  contentWidth: ownWidth = 0,
  gutter = 0,
  onMove,
  onOverflowY,
  onZoomChange,
  simultaneousWith,
  testID,
}: ZoomOptions) {
  const [zoomed, setZoomedState] = useState(false);
  // A pinch from 1× stops a scroll inside too, or the leading finger would
  // scroll it under the zoom (second review of PR #458).
  const [pinching, setPinching] = useState(false);
  const scale = useSharedValue(minZoom);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const size = useSharedValue({ height: 0, width: 0 });
  // Each gesture keeps its own start: the drag starting in the middle of a
  // pinch must not move the pinch's reference (review of PR #458).
  const pinchStart = useSharedValue({ focalX: 0, focalY: 0, scale: minZoom, x: 0, y: 0 });
  const panStart = useSharedValue({ x: 0, y: 0 });
  const lastDragY = useSharedValue(0);
  const pinchingNow = useSharedValue(false);
  // Final round 2, 11.5: the content stops at its own edges, not the gutter's.
  const side = useSharedValue(gutter);
  const tall = useSharedValue(contentHeight);
  const wide = useSharedValue(ownWidth);

  const setZoomed = (next: boolean) => {
    setZoomedState(next);
    onZoomChange?.(next);
  };

  const contentWidth = () => {
    "worklet";
    return wide.value > 0
      ? Math.min(wide.value, size.value.width)
      : Math.max(0, size.value.width - 2 * side.value);
  };

  const shownHeight = () => {
    "worklet";
    return tall.value > 0 ? Math.min(tall.value, size.value.height) : size.value.height;
  };

  const state = (): ZoomState => {
    "worklet";
    return { height: size.value.height, scale: scale.value, y: y.value };
  };

  const moved = () => {
    "worklet";
    onMove?.(state());
  };

  const settle = () => {
    "worklet";
    runOnJS(setZoomed)(scale.value > minZoom);
    moved();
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
      contentWidth(),
    );
    y.value = clampShift(
      zoomAround(from.y, from.scale, from.focalY, target) + fy - from.focalY,
      target,
      size.value.height,
      shownHeight(),
    );
    scale.value = target;
  };

  const base = Gesture.Pinch().withTestId(`${testID}-pinch`);
  const pinch = (simultaneousWith ? base.simultaneousWithExternalGesture(simultaneousWith) : base)
    .onStart((event) => {
      pinchingNow.value = true;
      runOnJS(setPinching)(true);
      beginPinch(event.focalX, event.focalY);
    })
    .onUpdate((event) => {
      pinchTo(pinchStart.value.scale * event.scale, event.focalX, event.focalY);
    })
    .onFinalize(() => {
      pinchingNow.value = false;
      runOnJS(setPinching)(false);
      if (scale.value > minZoom && scale.value < snapBelow) {
        // Barely zoomed: back to 1×, so the promotion's copy and swipe return.
        scale.value = withTiming(minZoom, { duration: snapMs });
        x.value = withTiming(0, { duration: snapMs });
        y.value = withTiming(0, { duration: snapMs });
        runOnJS(setZoomed)(false);
        onMove?.({ height: size.value.height, scale: minZoom, y: 0 });
        return;
      }
      settle();
    });

  const pan = Gesture.Pan()
    .withTestId(`${testID}-pan`)
    .enabled(zoomed)
    .averageTouches(true)
    .onStart(() => {
      panStart.value = { x: x.value, y: y.value };
      lastDragY.value = 0;
    })
    .onUpdate((event) => {
      const step = event.translationY - lastDragY.value;
      lastDragY.value = event.translationY;
      if (pinchingNow.value) {
        // The pinch moves the view; once a finger lifts, the drag goes on from here.
        panStart.value = { x: x.value - event.translationX, y: y.value - event.translationY };
        return;
      }
      x.value = clampShift(
        panStart.value.x + event.translationX,
        scale.value,
        size.value.width,
        contentWidth(),
      );
      const wanted = y.value + step;
      y.value = clampShift(wanted, scale.value, size.value.height, shownHeight());
      // 1.A: past the edge the drag goes on at the zoom's pace.
      if (onOverflowY && y.value !== wanted) onOverflowY((y.value - wanted) / scale.value, state());
      moved();
    });

  const doubleTap = Gesture.Tap()
    .withTestId(`${testID}-double-tap`)
    .numberOfTaps(2)
    // Final round 2, finding 6: two quick swipes are no double tap.
    .maxDistance(doubleTapReach)
    .onEnd((event) => {
      if (scale.value > minZoom) {
        scale.value = minZoom;
        x.value = 0;
        y.value = 0;
      } else {
        beginPinch(event.x, event.y);
        // 11.5: at least 2×, and as far as the content reaching both sides.
        const content = contentWidth();
        pinchTo(
          content > 0 ? Math.max(doubleTapZoom, size.value.width / content) : doubleTapZoom,
          event.x,
          event.y,
        );
      }
      settle();
    });

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value }, { scale: scale.value }],
  }));

  // The view may grow with the zoom (a promotion): the shift keeps to its new edges.
  const keepToEdges = (height: number, width: number) => {
    "worklet";
    // Under this it is at rest or on its way back to 1×, which must not be cut short.
    if (scale.value < snapBelow) return;
    x.set(clampShift(x.get(), scale.value, width, contentWidth()));
    y.set(clampShift(y.get(), scale.value, height, shownHeight()));
  };

  const onLayout = (event: LayoutChangeEvent) => {
    const { height, width } = event.nativeEvent.layout;
    size.set({ height, width });
    runOnUI(keepToEdges)(height, width);
  };

  useEffect(() => {
    side.value = gutter;
    tall.value = contentHeight;
    wide.value = ownWidth;
    // Turned, a tablet lays the view out before the picture's new width comes.
    runOnUI(() => {
      "worklet";
      if (scale.value < snapBelow) return;
      const { height, width } = size.value;
      x.value = clampShift(
        x.value,
        scale.value,
        width,
        ownWidth > 0 ? Math.min(ownWidth, width) : Math.max(0, width - 2 * gutter),
      );
      y.value = clampShift(
        y.value,
        scale.value,
        height,
        contentHeight > 0 ? Math.min(contentHeight, height) : height,
      );
    })();
  }, [contentHeight, gutter, ownWidth, scale, side, size, tall, wide, x, y]);

  return {
    gesture: Gesture.Race(doubleTap, Gesture.Simultaneous(pinch, pan)),
    onLayout,
    pinching,
    scale,
    size,
    style,
    y,
    zoomed,
  };
}
