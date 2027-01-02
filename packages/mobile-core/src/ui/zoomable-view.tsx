import type { ReactNode } from "react";
import {
  type LayoutChangeEvent,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated from "react-native-reanimated";

import { useZoom } from "./use-zoom";

/**
 * Testeo 2 (owner approved): what an image viewer shows, zoomable the same on
 * iOS and Android with the PDF viewer's tested zoom. The view clips its zoomed
 * content; at 1× one finger is left to what lies under it. With `scroll`, the
 * content scrolls at 1× beside the pinch, as the PDF pages do, and holds still
 * while zoomed or pinched.
 */
export function ZoomableView({
  children,
  contentHeight,
  gestureID,
  gutter,
  onZoomChange,
  scroll,
  style,
  testID,
}: {
  children: ReactNode;
  /** The content's own height, and its room at each side, where the view is larger than it. */
  contentHeight?: number;
  gutter?: number;
  /** Names the gestures under test, `${gestureID}-pinch` and so on; the testID by default. */
  gestureID?: string;
  onZoomChange?: (zoomed: boolean) => void;
  /** Scrolls the content at 1× (its container style and testID). */
  scroll?: {
    contentContainerStyle: StyleProp<ViewStyle>;
    onLayout?: (event: LayoutChangeEvent) => void;
    testID: string;
  };
  style?: StyleProp<ViewStyle>;
  testID: string;
}) {
  const id = gestureID ?? testID;
  const scrolling = Gesture.Native().withTestId(`${id}-scroll`);
  const zoom = useZoom({
    contentHeight,
    gutter,
    onZoomChange,
    simultaneousWith: scroll === undefined ? undefined : scrolling,
    testID: id,
  });
  return (
    <GestureDetector gesture={zoom.gesture}>
      <View
        collapsable={false}
        onLayout={zoom.onLayout}
        style={[styles.view, style]}
        testID={testID}
      >
        <Animated.View style={[styles.content, zoom.style]} testID={`${testID}-content`}>
          {scroll === undefined ? (
            children
          ) : (
            <GestureDetector gesture={scrolling}>
              <ScrollView
                contentContainerStyle={scroll.contentContainerStyle}
                onLayout={scroll.onLayout}
                scrollEnabled={!zoom.zoomed && !zoom.pinching}
                showsVerticalScrollIndicator={false}
                testID={scroll.testID}
              >
                {children}
              </ScrollView>
            </GestureDetector>
          )}
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1 },
  view: { overflow: "hidden" },
});
