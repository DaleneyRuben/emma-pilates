import type { PromotionDto } from "@pilates/api-contracts";
import { LineIcon, spacing, Text } from "@pilates/mobile-core";
import { useEffect, useState } from "react";
import {
  Animated,
  FlatList,
  type ListRenderItemInfo,
  Modal,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  PanResponder,
  PixelRatio,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { Line } from "react-native-svg";

import { useResolvePublicUrl } from "../client-fetcher";
import { choosePromotionImageSource } from "./promotion-image";
import { ZoomableImage } from "./zoomable-image";

// Follow-up 319 (C02v): the photo viewer's near-black ground, so the artwork's
// own colours read true.
const viewerGround = "#1E1716";
const closeDistance = 120;

// Built once per viewer: a swipe down drags the page and, past 120 pt or
// thrown, closes it. `box` carries the latest zoom state and close callback.
function createDismiss() {
  const drop = new Animated.Value(0);
  let box = { zoomed: false, onClose: (): void => undefined };
  const update = (next: typeof box) => {
    box = next;
  };
  const back = () => Animated.spring(drop, { toValue: 0, useNativeDriver: true }).start();
  const responder = PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => !box.zoomed && g.dy > 12 && g.dy > Math.abs(g.dx) * 2,
    onPanResponderMove: (_, g) => drop.setValue(Math.max(0, g.dy)),
    onPanResponderRelease: (_, g) => {
      if (g.dy > closeDistance || g.vy > 1) {
        drop.setValue(0);
        box.onClose();
        return;
      }
      back();
    },
    onPanResponderTerminate: back,
  });
  return { drop, responder, update };
}

type PromotionViewerProps = {
  onClose: () => void;
  onImageMissing: (sourceUrl: string) => void;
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
  const { width } = useWindowDimensions();
  const imageHeight = Math.round((width * 9) / 16);
  const [index, setIndex] = useState(startIndex ?? 0);
  const [zoomed, setZoomed] = useState(false);
  const [openedAt, setOpenedAt] = useState(startIndex);
  if (startIndex !== openedAt) {
    setOpenedAt(startIndex);
    if (startIndex !== null) setIndex(startIndex);
    setZoomed(false);
  }
  const [{ drop, responder, update }] = useState(createDismiss);
  useEffect(() => {
    update({ zoomed, onClose });
  });

  const settle = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const page = Math.round(event.nativeEvent.contentOffset.x / width);
    setIndex(Math.max(0, Math.min(promotions.length - 1, page)));
  };
  const renderPage = ({ item }: ListRenderItemInfo<PromotionDto>) => {
    const source = choosePromotionImageSource(item.image.sources, width, PixelRatio.get());
    return (
      <View style={[styles.page, { width }]} testID="promotion-viewer-page">
        {source === undefined ? null : (
          <ZoomableImage
            height={imageHeight}
            label={item.headline}
            onError={() => onImageMissing(source.url)}
            onZoomChange={setZoomed}
            uri={resolve(source.url)}
            width={width}
          />
        )}
        {zoomed ? null : (
          <View style={styles.copy}>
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
  };

  return (
    <Modal
      animationType="fade"
      onRequestClose={onClose}
      testID="promotion-viewer"
      visible={startIndex !== null && promotions.length > 0}
    >
      <SafeAreaProvider>
        <SafeAreaView style={styles.viewer}>
          <View style={styles.topRow}>
            <View style={styles.soft}>
              <Text tone="onDark" variant="compacto-600">
                {promotions.length > 1 ? `${index + 1} de ${promotions.length}` : ""}
              </Text>
            </View>
            <Pressable
              accessibilityLabel="Cerrar"
              accessibilityRole="button"
              hitSlop={spacing.sm}
              onPress={onClose}
              style={styles.close}
            >
              <LineIcon color="#FFFBFB" size={22} strokeWidth={1.6}>
                <Line x1="6" x2="18" y1="6" y2="18" />
                <Line x1="18" x2="6" y1="6" y2="18" />
              </LineIcon>
            </Pressable>
          </View>
          <Animated.View
            {...responder.panHandlers}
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
          >
            <FlatList
              data={promotions}
              getItemLayout={(_, i) => ({ index: i, length: width, offset: width * i })}
              horizontal
              initialScrollIndex={Math.min(startIndex ?? 0, Math.max(0, promotions.length - 1))}
              keyExtractor={(promotion) => promotion.id}
              onMomentumScrollEnd={settle}
              pagingEnabled
              renderItem={renderPage}
              scrollEnabled={!zoomed}
              showsHorizontalScrollIndicator={false}
              testID="promotion-viewer-pages"
            />
          </Animated.View>
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1 },
  close: {
    alignItems: "center",
    backgroundColor: "rgba(255,251,251,0.14)",
    borderRadius: 22,
    height: 44,
    justifyContent: "center",
    width: 44,
  },
  copy: { gap: spacing.smd, paddingHorizontal: spacing.xlSm, paddingTop: spacing.xlSm },
  page: { flex: 1, justifyContent: "center" },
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
