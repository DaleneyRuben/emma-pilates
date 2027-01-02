import type { PromotionDto } from "@pilates/api-contracts";
import { colors, LineIcon, spacing, Text, useIsTablet } from "@pilates/mobile-core";
import { useEffect, useState } from "react";
import {
  type AccessibilityActionEvent,
  Animated,
  type GestureResponderEvent,
  Modal,
  PixelRatio,
  Pressable,
  StatusBar,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { Line } from "react-native-svg";

import { useResolvePublicUrl } from "../client-fetcher";
import { choosePromotionImageSource, viewerImageSize } from "./promotion-image";
import { dragKind, releaseSpeed, settlePage, shouldClose, type ViewerDrag } from "./viewer-drag";
import { ZoomableImage } from "./zoomable-image";

const adjustActions = [{ name: "increment" }, { name: "decrement" }];

/** A zero-length native animation: it reaches the native side at once. */
function jump(value: Animated.Value, toValue: number) {
  Animated.timing(value, { duration: 0, toValue, useNativeDriver: true }).start();
}

// Follow-up 319 (C02v): the photo viewer's near-black ground, so the artwork's
// own colours read true.
const viewerGround = "#1E1716";

type Box = {
  count: number;
  index: number;
  onClose: () => void;
  onPage: (index: number) => void;
  width: number;
  zoomed: boolean;
};

type Track = {
  x: number;
  y: number;
  lastX: number;
  lastY: number;
  at: number;
  vx: number;
  vy: number;
};

// Built once per viewer: one finger at rest drags the row of pages sideways
// or the whole page down (viewer-drag.ts says which). It reads the raw touch
// events, which bubble up from the image and the copy: inside the Modal the
// responder system never delivered a one-finger move to the page, so neither
// the swipe down nor a JavaScript swipe sideways worked on the devices.
// `box` carries the latest page, size, zoom state and callbacks.
function createDrag() {
  const slide = new Animated.Value(0);
  const drop = new Animated.Value(0);
  let box: Box = {
    count: 0,
    index: 0,
    onClose: () => undefined,
    onPage: () => undefined,
    width: 0,
    zoomed: false,
  };
  let track: Track | null = null;
  let kind: ViewerDrag | null = null;
  // The page a drag just sprang to, so the realign effect leaves its spring be.
  let turnedTo: number | null = null;
  const update = (next: Box) => {
    box = next;
  };
  const spring = (value: Animated.Value, toValue: number) =>
    Animated.spring(value, { toValue, useNativeDriver: true }).start();
  const back = () => {
    spring(slide, -box.index * box.width);
    spring(drop, 0);
    track = null;
    kind = null;
  };
  const follow = (dx: number, dy: number) => {
    if (kind === "close") {
      drop.setValue(Math.max(0, dy));
      return;
    }
    const atEdge = (box.index === 0 && dx > 0) || (box.index === box.count - 1 && dx < 0);
    slide.setValue(-box.index * box.width + (atEdge ? dx / 3 : dx));
  };
  const settle = (dx: number, dy: number, vx: number, vy: number) => {
    if (kind === "close") {
      if (!shouldClose(dy, vy)) return back();
      track = null;
      kind = null;
      // The page fades out where the finger left it; opening resets it.
      return box.onClose();
    }
    const next = settlePage({ ...box, dx, vx });
    track = null;
    kind = null;
    spring(slide, -next * box.width);
    if (next === box.index) return;
    turnedTo = next;
    box.onPage(next);
  };
  /** Whether the shown page is the one a drag already sprang to. */
  const turnedBy = (index: number) => {
    const own = turnedTo === index;
    turnedTo = null;
    return own;
  };

  const onTouchStart = (event: GestureResponderEvent) => {
    const { pageX, pageY, timestamp, touches } = event.nativeEvent;
    if (track !== null && touches.length > 1) return back();
    if (box.zoomed || touches.length > 1) return;
    track = { x: pageX, y: pageY, lastX: pageX, lastY: pageY, at: timestamp, vx: 0, vy: 0 };
    kind = null;
  };
  const onTouchMove = (event: GestureResponderEvent) => {
    if (track === null) return;
    const { pageX, pageY, timestamp, touches } = event.nativeEvent;
    if (box.zoomed || touches.length > 1) return back();
    const elapsed = Math.max(1, timestamp - track.at);
    track = {
      ...track,
      lastX: pageX,
      lastY: pageY,
      at: timestamp,
      vx: (pageX - track.lastX) / elapsed,
      vy: (pageY - track.lastY) / elapsed,
    };
    kind ??= dragKind(pageX - track.x, pageY - track.y);
    if (kind !== null) follow(pageX - track.x, pageY - track.y);
  };
  const onTouchEnd = (event: GestureResponderEvent) => {
    if (track === null) return;
    if (kind === null) {
      track = null;
      return;
    }
    const { pageX, pageY, timestamp } = event.nativeEvent;
    const idle = timestamp - track.at;
    settle(
      pageX - track.x,
      pageY - track.y,
      releaseSpeed(track.vx, idle),
      releaseSpeed(track.vy, idle),
    );
  };
  const handlers = { onTouchCancel: back, onTouchEnd, onTouchMove, onTouchStart };
  return { drop, handlers, slide, turnedBy, update };
}

type PromotionViewerProps = {
  onClose: () => void;
  /** Called with the promotion's id when its image fails to load. */
  onImageMissing: (promotionId: string) => void;
  promotions: readonly PromotionDto[];
  /** The promotion that opened the viewer; null keeps it closed. */
  startIndex: number | null;
};

/**
 * Follow-up 319 (C02v, C02v2): the promotion images over the whole screen.
 * A swipe sideways moves between promotions, a swipe down or «Cerrar» closes,
 * a pinch or a double tap zooms (the copy hides while zoomed).
 */
export function PromotionViewer({
  onClose,
  onImageMissing,
  promotions,
  startIndex,
}: PromotionViewerProps) {
  const resolve = useResolvePublicUrl();
  const window = useWindowDimensions();
  // Follow-up 320 (02Tv): the pages follow the body's measured size, which
  // tracks a rotation even where the window's size inside the Modal lags, and
  // in landscape the image fits the body's height.
  const wide = useIsTablet();
  const [body, setBody] = useState({ height: 0, width: 0 });
  const width = body.width > 0 ? body.width : window.width;
  const image = viewerImageSize(width, body.height);
  const fitted = image.width < width;
  const count = promotions.length;
  const [index, setIndex] = useState(startIndex ?? 0);
  const [zoomed, setZoomed] = useState(false);
  const [openedAt, setOpenedAt] = useState(startIndex);
  const shown = Math.min(index, Math.max(0, count - 1));
  if (startIndex !== openedAt) {
    setOpenedAt(startIndex);
    if (startIndex !== null) setIndex(Math.min(startIndex, Math.max(0, count - 1)));
    setZoomed(false);
  }
  const [{ drop, handlers, slide, turnedBy, update }] = useState(createDrag);
  useEffect(() => {
    update({ count, index: shown, onClose, onPage: setIndex, width, zoomed });
  }, [count, onClose, shown, update, width, zoomed]);
  // Opening, a rotation, a list that shrank or a screen reader's page turn puts
  // the row on the shown page; a drag's own turn keeps its spring. A zero-length
  // native animation, not setValue: after a rotation the native side only took
  // a plain setValue at the next update, one size behind.
  useEffect(() => {
    if (turnedBy(shown)) return;
    jump(slide, -shown * width);
  }, [openedAt, shown, slide, turnedBy, width]);
  useEffect(() => {
    if (openedAt !== null) jump(drop, 0);
  }, [drop, openedAt]);
  const turn = (event: AccessibilityActionEvent) => {
    const step = event.nativeEvent.actionName === "increment" ? 1 : -1;
    setIndex(Math.max(0, Math.min(count - 1, shown + step)));
  };

  return (
    <Modal
      animationType="fade"
      onRequestClose={onClose}
      supportedOrientations={["portrait", "landscape"]}
      testID="promotion-viewer"
      visible={startIndex !== null && count > 0}
    >
      {/* A Modal is its own window on Android: the zoom's gestures need a root in it. */}
      <GestureHandlerRootView style={styles.root}>
        <SafeAreaProvider>
          {/* Light clock and battery over the near-black ground; closing the
            viewer unmounts it and the app's own style comes back. */}
          <StatusBar barStyle="light-content" />
          <SafeAreaView style={styles.viewer}>
            <View style={styles.topRow}>
              <View style={styles.soft}>
                <Text tone="onDark" variant={wide ? "enlace-cuerpo" : "boton-chico"}>
                  {count > 1 ? `${shown + 1} de ${count}` : ""}
                </Text>
              </View>
              <Pressable
                accessibilityLabel="Cerrar"
                accessibilityRole="button"
                hitSlop={spacing.sm}
                onPress={onClose}
                style={styles.close}
              >
                <LineIcon color={colors.white} size={22} strokeWidth={1.6}>
                  <Line x1="6" x2="18" y1="6" y2="18" />
                  <Line x1="18" x2="6" y1="6" y2="18" />
                </LineIcon>
              </Pressable>
            </View>
            <Animated.View
              {...handlers}
              onLayout={(event) => {
                const { height: bodyHeight, width: bodyWidth } = event.nativeEvent.layout;
                setBody({ height: bodyHeight, width: bodyWidth });
              }}
              style={[
                styles.body,
                {
                  opacity: drop.interpolate({
                    inputRange: [0, 300],
                    outputRange: [1, 0.4],
                    extrapolate: "clamp",
                  }),
                  transform: [{ translateY: drop }],
                },
              ]}
              testID="promotion-viewer-body"
            >
              <Animated.View
                style={[styles.row, { width: width * count, transform: [{ translateX: slide }] }]}
                testID="promotion-viewer-pages"
              >
                {promotions.map((item, i) => {
                  const source = choosePromotionImageSource(
                    item.image.sources,
                    image.width,
                    PixelRatio.get(),
                  );
                  const current = i === shown;
                  return (
                    <View
                      // A screen reader cannot swipe the row: the shown page is
                      // one adjustable element that steps between promotions.
                      accessibilityActions={count > 1 ? adjustActions : undefined}
                      accessibilityElementsHidden={!current}
                      accessibilityLabel={`${item.headline}. ${item.description}`}
                      accessibilityRole={count > 1 ? "adjustable" : "image"}
                      accessibilityValue={count > 1 ? { text: `${i + 1} de ${count}` } : undefined}
                      accessible={current}
                      onAccessibilityAction={turn}
                      importantForAccessibility={current ? "auto" : "no-hide-descendants"}
                      key={item.id}
                      style={[styles.page, { width }]}
                      testID="promotion-viewer-page"
                    >
                      {source === undefined ? null : (
                        <ZoomableImage
                          height={image.height}
                          id={item.id}
                          label={item.headline}
                          onError={() => onImageMissing(item.id)}
                          onZoomChange={setZoomed}
                          room={
                            zoomed && current && body.height > 0
                              ? { height: body.height, width }
                              : null
                          }
                          uri={resolve(source.url)}
                          width={image.width}
                        />
                      )}
                      {zoomed && current ? null : (
                        <View
                          style={[
                            styles.copy,
                            // 02Tv: the copy lines up with a fitted image's edges.
                            { paddingHorizontal: fitted ? 0 : spacing.xlSm, width: image.width },
                          ]}
                          testID="promotion-viewer-copy"
                        >
                          <Text tone="onDark" variant="titulo-seccion">
                            {item.headline}
                          </Text>
                          <View style={styles.soft}>
                            <Text tone="onDark" variant="cuerpo">
                              {item.description}
                            </Text>
                          </View>
                        </View>
                      )}
                    </View>
                  );
                })}
              </Animated.View>
            </Animated.View>
          </SafeAreaView>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  // C02v2: a zoomed image stays under «1 de 3» and «Cerrar», never over them.
  body: { flex: 1, overflow: "hidden" },
  close: {
    alignItems: "center",
    backgroundColor: "rgba(255,251,251,0.14)",
    borderRadius: 22,
    height: 44,
    justifyContent: "center",
    width: 44,
  },
  copy: { gap: spacing.smd, paddingTop: spacing.xlSm },
  page: { alignItems: "center", justifyContent: "center" },
  row: { flex: 1, flexDirection: "row" },
  soft: { opacity: 0.85 },
  topRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  viewer: { backgroundColor: viewerGround, flex: 1 },
});
