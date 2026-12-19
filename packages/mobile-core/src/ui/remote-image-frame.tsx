import { useEffect, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  type ImageResizeMode,
  StyleSheet,
  View,
  type ViewStyle,
} from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

import { QueryFailure } from "./query-failure";
import { colors } from "./tokens";

const SHIMMER_WIDTH = 200;
const SHIMMER_MS = 1300;
const FADE_MS = 200;

type RemoteImageFrameProps = {
  accessibilityLabel: string;
  /** The query that fetches the image failed. */
  failed?: boolean;
  /** What the «Reintentar» failure says. */
  failureLabel: string;
  /** The box's final height, from the first frame, so nothing below it moves. */
  height: number;
  /** Room between the box's edge and the skeleton (14 inside a card's frame). */
  inset?: number;
  onRetry: () => void;
  resizeMode?: ImageResizeMode;
  /** The box's own look (background, border, radius); its size comes from `height` and `width`. */
  style?: ViewStyle;
  testID: string;
  /** The image once fetched; `null` or `undefined` while it is on its way. */
  uri: string | null | undefined;
  width?: ViewStyle["width"];
};

/**
 * Follow-up 325 (option A, owner 2026-12-04): a remote image's box keeps its
 * final size while it loads. A rosa 100 skeleton with a soft light sweeping
 * across fills it (static with Reduce Motion), the image fades in over it once
 * drawn, and a failure offers «Reintentar».
 */
export function RemoteImageFrame(props: RemoteImageFrameProps) {
  // A new image starts over: skeleton, then its own fade.
  return <FrameBody key={props.uri ?? ""} {...props} />;
}

function FrameBody({
  accessibilityLabel,
  failed = false,
  failureLabel,
  height,
  inset = 0,
  onRetry,
  resizeMode = "contain",
  style,
  testID,
  uri,
  width = "100%",
}: RemoteImageFrameProps) {
  const [drawn, setDrawn] = useState(false);
  const [broken, setBroken] = useState(false);
  const [opacity] = useState(() => new Animated.Value(0));
  const reduceMotion = useReduceMotion();

  if (failed || broken) {
    return (
      <QueryFailure
        label={failureLabel}
        onRetry={() => {
          setBroken(false);
          onRetry();
        }}
        variant="inCard"
      />
    );
  }

  const radius = typeof style?.borderRadius === "number" ? style.borderRadius : 0;
  return (
    <View style={[style, styles.frame, { height, width }]} testID={testID}>
      {drawn ? null : (
        <View
          accessibilityLabel={`Cargando: ${accessibilityLabel}`}
          accessibilityRole="progressbar"
          style={[styles.skeleton, { borderRadius: Math.max(radius - inset, 8), margin: inset }]}
          testID={`${testID}-skeleton`}
        >
          {reduceMotion === false ? <Shimmer /> : null}
        </View>
      )}
      {uri == null ? null : (
        <Animated.Image
          accessibilityLabel={accessibilityLabel}
          onError={() => setBroken(true)}
          onLoad={() => {
            setDrawn(true);
            if (reduceMotion === false) {
              Animated.timing(opacity, {
                duration: FADE_MS,
                easing: Easing.out(Easing.quad),
                toValue: 1,
                useNativeDriver: true,
              }).start();
            } else opacity.setValue(1);
          }}
          resizeMode={resizeMode}
          source={{ uri }}
          style={[StyleSheet.absoluteFill, { opacity }]}
          testID={`${testID}-image`}
        />
      )}
    </View>
  );
}

/** The light that sweeps the skeleton, 200 wide, every 1.3 s. */
function Shimmer() {
  const [span, setSpan] = useState(0);
  const [offset] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (span === 0) return;
    const sweep = Animated.loop(
      Animated.timing(offset, {
        duration: SHIMMER_MS,
        easing: Easing.linear,
        toValue: 1,
        useNativeDriver: true,
      }),
    );
    sweep.start();
    return () => sweep.stop();
  }, [offset, span]);
  const translateX = offset.interpolate({
    inputRange: [0, 1],
    outputRange: [-SHIMMER_WIDTH, span],
  });
  return (
    <View
      onLayout={(event) => setSpan(event.nativeEvent.layout.width)}
      style={StyleSheet.absoluteFill}
    >
      <Animated.View style={[styles.band, { transform: [{ translateX }] }]}>
        <Svg height="100%" width={SHIMMER_WIDTH}>
          <Defs>
            <LinearGradient id="shimmer" x1="0" x2="1" y1="0" y2="0">
              <Stop offset="0" stopColor="#FFFBFB" stopOpacity={0} />
              <Stop offset="0.5" stopColor="#FFFBFB" stopOpacity={0.75} />
              <Stop offset="1" stopColor="#FFFBFB" stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Rect fill="url(#shimmer)" height="100%" width={SHIMMER_WIDTH} />
        </Svg>
      </Animated.View>
    </View>
  );
}

/** `undefined` until the setting is read, so nothing moves before it is known. */
function useReduceMotion() {
  const [reduce, setReduce] = useState<boolean | undefined>(undefined);
  useEffect(() => {
    let cancelled = false;
    void AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (!cancelled) setReduce(value);
      })
      .catch(() => {
        if (!cancelled) setReduce(true);
      });
    const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduce);
    return () => {
      cancelled = true;
      subscription.remove();
    };
  }, []);
  return reduce;
}

const styles = StyleSheet.create({
  band: { bottom: 0, left: 0, position: "absolute", top: 0, width: SHIMMER_WIDTH },
  frame: { overflow: "hidden" },
  skeleton: { backgroundColor: colors.skeleton, flex: 1, overflow: "hidden" },
});
