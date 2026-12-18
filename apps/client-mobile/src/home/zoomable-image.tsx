import { ZoomableView } from "@pilates/mobile-core";
import { Image } from "react-native";

type ZoomableImageProps = {
  height: number;
  /** Names the zoom's gestures under test. */
  id: string;
  label: string;
  onError?: () => void;
  onZoomChange: (zoomed: boolean) => void;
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
  uri,
  width,
}: ZoomableImageProps) {
  return (
    <ZoomableView
      gestureID={`promotion-viewer-zoom-${id}`}
      onZoomChange={onZoomChange}
      style={{ height, width }}
      testID="promotion-viewer-image-frame"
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
    </ZoomableView>
  );
}
