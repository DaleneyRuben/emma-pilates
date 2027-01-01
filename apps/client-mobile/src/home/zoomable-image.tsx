import { ZoomableView } from "@pilates/mobile-core";
import { Image, StyleSheet, View } from "react-native";

type ZoomableImageProps = {
  height: number;
  /** Names the zoom's gestures under test. */
  id: string;
  label: string;
  onError?: () => void;
  onZoomChange: (zoomed: boolean) => void;
  /** Enlarged, it grows into the viewer's whole body; null at its own size. */
  room: { height: number; width: number } | null;
  uri: string;
  width: number;
};

/**
 * Follow-up 319 (C02v2): a promotion image that a pinch or a double tap
 * enlarges and a double tap brings back. Testeo 2 (owner approved): the same
 * zoom as the other image viewers, on iOS and Android alike. One finger pans
 * only while zoomed, so at rest the swipe between promotions and the swipe
 * down still work.
 */
export function ZoomableImage({
  height,
  id,
  label,
  onError,
  onZoomChange,
  room,
  uri,
  width,
}: ZoomableImageProps) {
  const frame = room === null ? { height, width } : room;
  return (
    <ZoomableView
      contentHeight={height}
      gutter={(frame.width - width) / 2}
      gestureID={`promotion-viewer-zoom-${id}`}
      onZoomChange={onZoomChange}
      // While the fingers are still down it already shows past its own frame.
      style={[styles.frame, frame]}
      testID="promotion-viewer-image-frame"
    >
      <View style={styles.middle}>
        <Image
          accessibilityIgnoresInvertColors
          accessibilityLabel={label}
          onError={onError}
          resizeMode="contain"
          source={{ uri }}
          style={{ height, width }}
          testID="promotion-viewer-image"
        />
      </View>
    </ZoomableView>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: "visible" },
  middle: { alignItems: "center", flex: 1, justifyContent: "center" },
});
