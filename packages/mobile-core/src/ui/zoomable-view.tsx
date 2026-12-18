import type { ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { GestureDetector } from "react-native-gesture-handler";
import Animated from "react-native-reanimated";

import { useZoom } from "./use-zoom";

/**
 * Testeo 2 (owner approved): what an image viewer shows, zoomable the same on
 * iOS and Android with the PDF viewer's tested zoom. The view clips its zoomed
 * content; at 1× one finger is left to what lies under it.
 */
export function ZoomableView({
  children,
  gestureID,
  onZoomChange,
  style,
  testID,
}: {
  children: ReactNode;
  /** Names the gestures under test, `${gestureID}-pinch` and so on; the testID by default. */
  gestureID?: string;
  onZoomChange?: (zoomed: boolean) => void;
  style?: StyleProp<ViewStyle>;
  testID: string;
}) {
  const zoom = useZoom({ onZoomChange, testID: gestureID ?? testID });
  return (
    <GestureDetector gesture={zoom.gesture}>
      <View
        collapsable={false}
        onLayout={zoom.onLayout}
        style={[styles.view, style]}
        testID={testID}
      >
        <Animated.View style={[styles.content, zoom.style]} testID={`${testID}-content`}>
          {children}
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1 },
  view: { overflow: "hidden" },
});
