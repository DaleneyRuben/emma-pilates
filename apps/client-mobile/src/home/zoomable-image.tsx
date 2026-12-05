import { useEffect, useState } from "react";
import {
  Animated,
  type GestureResponderEvent,
  Image,
  type NativeTouchEvent,
  PanResponder,
  View,
} from "react-native";

const maxScale = 4;
const doubleTapScale = 2.5;
const doubleTapWindowMs = 300;
const tapSlop = 10;

type ZoomableImageProps = {
  height: number;
  label: string;
  onError?: () => void;
  onZoomChange: (zoomed: boolean) => void;
  uri: string;
  width: number;
};

type Box = { height: number; width: number; onZoomChange: (zoomed: boolean) => void };

const distance = (touches: readonly NativeTouchEvent[]) => {
  const [a, b] = touches;
  if (a === undefined || b === undefined) return 0;
  return Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY);
};

// Built once per image: the zoom's animated values, its gesture state and the
// responder. `box` carries the latest size and callback, set after each render.
function createZoom() {
  const scale = new Animated.Value(1);
  const pan = new Animated.ValueXY({ x: 0, y: 0 });
  let box: Box = { height: 0, width: 0, onZoomChange: () => undefined };
  const update = (next: Box) => {
    box = next;
  };
  let now = { scale: 1, x: 0, y: 0 };
  let from = { scale: 1, x: 0, y: 0, distance: 0 };
  let tap = { at: 0, x: 0, y: 0, moved: false };

  const bounded = (value: number, size: number, zoom: number) => {
    const limit = (size * (zoom - 1)) / 2;
    return Math.max(-limit, Math.min(limit, value));
  };
  const show = (next: typeof now, animate: boolean) => {
    const was = now.scale > 1;
    now = next;
    if (animate) {
      Animated.parallel([
        Animated.spring(scale, { toValue: next.scale, useNativeDriver: true }),
        Animated.spring(pan, { toValue: { x: next.x, y: next.y }, useNativeDriver: true }),
      ]).start();
    } else {
      scale.setValue(next.scale);
      pan.setValue({ x: next.x, y: next.y });
    }
    if (was !== next.scale > 1) box.onZoomChange(next.scale > 1);
  };
  const claims = (event: GestureResponderEvent) =>
    event.nativeEvent.touches.length === 2 || now.scale > 1;

  const responder = PanResponder.create({
    onStartShouldSetPanResponder: claims,
    onMoveShouldSetPanResponder: claims,
    onPanResponderTerminationRequest: () => now.scale === 1,
    onPanResponderGrant: (event) => {
      from = { ...now, distance: distance(event.nativeEvent.touches) };
    },
    onPanResponderMove: (event, state) => {
      const touches = event.nativeEvent.touches;
      if (touches.length === 2) {
        const apart = distance(touches);
        if (from.distance === 0) {
          from = { ...now, distance: apart };
          return;
        }
        const zoom = Math.max(1, Math.min(maxScale, (from.scale * apart) / from.distance));
        show(
          { scale: zoom, x: bounded(now.x, box.width, zoom), y: bounded(now.y, box.height, zoom) },
          false,
        );
        return;
      }
      if (now.scale > 1) {
        show(
          {
            scale: now.scale,
            x: bounded(from.x + state.dx, box.width, now.scale),
            y: bounded(from.y + state.dy, box.height, now.scale),
          },
          false,
        );
      }
    },
    onPanResponderRelease: () => {
      from = { ...from, distance: 0 };
      if (now.scale < 1.05) show({ scale: 1, x: 0, y: 0 }, true);
    },
  });

  const touchStart = (event: GestureResponderEvent) => {
    const { pageX, pageY, touches } = event.nativeEvent;
    tap = { ...tap, x: pageX, y: pageY, moved: touches.length > 1 };
  };
  const touchEnd = (event: GestureResponderEvent) => {
    const { pageX, pageY, timestamp } = event.nativeEvent;
    const still =
      !tap.moved && Math.abs(pageX - tap.x) < tapSlop && Math.abs(pageY - tap.y) < tapSlop;
    if (!still) {
      tap = { ...tap, at: 0 };
      return;
    }
    if (timestamp - tap.at < doubleTapWindowMs) {
      tap = { ...tap, at: 0 };
      show(now.scale > 1 ? { scale: 1, x: 0, y: 0 } : { scale: doubleTapScale, x: 0, y: 0 }, true);
      return;
    }
    tap = { ...tap, at: timestamp };
  };
  return { pan, responder, scale, touchEnd, touchStart, update };
}

/**
 * Follow-up 319 (C02v2): a promotion image that a pinch or a double tap
 * enlarges and a double tap brings back. One finger pans only while zoomed,
 * so at rest the swipe between promotions and the swipe down still work.
 * Built on React Native's own responder: no native module, so an OTA carries it.
 */
export function ZoomableImage({
  height,
  label,
  onError,
  onZoomChange,
  uri,
  width,
}: ZoomableImageProps) {
  const [zoom] = useState(createZoom);
  useEffect(() => {
    zoom.update({ height, width, onZoomChange });
  });

  return (
    <View
      {...zoom.responder.panHandlers}
      onTouchEnd={zoom.touchEnd}
      onTouchStart={zoom.touchStart}
      style={{ height, width }}
      testID="promotion-viewer-image-frame"
    >
      <Animated.View
        style={{
          transform: [
            { translateX: zoom.pan.x },
            { translateY: zoom.pan.y },
            { scale: zoom.scale },
          ],
        }}
      >
        <Image
          accessibilityIgnoresInvertColors
          accessibilityLabel={label}
          onError={onError}
          resizeMode="contain"
          source={{ uri }}
          style={{ height, width }}
          testID="promotion-viewer-image"
        />
      </Animated.View>
    </View>
  );
}
