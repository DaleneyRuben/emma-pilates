import { createContext, useContext, useState, type ReactNode } from "react";
import {
  type AccessibilityActionEvent,
  Animated,
  PanResponder,
  Pressable,
  StyleSheet,
  View,
} from "react-native";

import { Glyph } from "./glyph";
import { Text } from "./text";
import { colors } from "./tokens";

const removeActions = [{ name: "remove", label: "Borrar" }];
const RemoveContext = createContext<(() => void) | null>(null);

/**
 * The «Borrar» action for the focusable row inside a `SwipeToRemove`: the
 * frame is no screen reader element, so VoiceOver and TalkBack offer the
 * action only on the row they focus. Spread it on that row; outside a swipe it
 * is empty.
 */
export function useRemoveAction(): {
  accessibilityActions?: typeof removeActions;
  onAccessibilityAction?: (event: AccessibilityActionEvent) => void;
} {
  const onRemove = useContext(RemoveContext);
  if (onRemove === null) return {};
  return {
    accessibilityActions: removeActions,
    onAccessibilityAction: ({ nativeEvent }) => {
      if (nativeEvent.actionName === "remove") onRemove();
    },
  };
}

const actionWidth = 96;
// A drag shorter than this, or more vertical than horizontal, is a tap or a
// scroll, never the swipe.
const dragThreshold = 12;

function createSwipe() {
  const offset = new Animated.Value(0);
  let opened = false;
  const settle = (open: boolean) => {
    opened = open;
    Animated.spring(offset, {
      bounciness: 0,
      toValue: open ? -actionWidth : 0,
      useNativeDriver: true,
    }).start();
  };
  const responder = PanResponder.create({
    onMoveShouldSetPanResponder: (_event, { dx, dy }) =>
      Math.abs(dx) > dragThreshold && Math.abs(dx) > Math.abs(dy) * 1.5,
    onPanResponderMove: (_event, { dx }) => {
      const start = opened ? -actionWidth : 0;
      offset.setValue(Math.min(0, Math.max(-actionWidth * 1.4, start + dx)));
    },
    onPanResponderRelease: (_event, { dx, vx }) => {
      const start = opened ? -actionWidth : 0;
      settle(start + dx < -actionWidth / 2 || vx < -0.5);
    },
    onPanResponderTerminate: () => settle(opened),
  });
  // Nothing under the row shows until it moves.
  const moved = offset.interpolate({
    extrapolate: "clamp",
    inputRange: [-1, 0],
    outputRange: [1, 0],
  });
  return { moved, offset, responder };
}

/**
 * Walkthrough n.º 10 (C19c, E-F15): swiping the row to the left uncovers a
 * 96 pt «Borrar» in Destructivo on Marfil (1.7.0 C19c); tapping it removes the row. Screen
 * readers reach the same «Borrar» as the action of the row inside, which
 * takes it from `useRemoveAction`. At rest the row has no fill, so the ground
 * behind it is never cut (C19, 19T); its Marfil comes with the swipe.
 * Maestro taps the button by `${testID}-remove`.
 * Built on React Native's own responder, so it needs no native module (an OTA
 * carries it).
 */
export function SwipeToRemove({
  children,
  onRemove,
  testID,
}: {
  children: ReactNode;
  onRemove: () => void;
  testID?: string;
}) {
  // Built once: the responder keeps the row's offset and whether it is open.
  const [{ moved, offset, responder }] = useState(createSwipe);

  return (
    <View
      accessibilityActions={removeActions}
      onAccessibilityAction={({ nativeEvent }) => {
        if (nativeEvent.actionName === "remove") onRemove();
      }}
      style={styles.frame}
      testID={testID}
    >
      <Animated.View
        style={[styles.under, { opacity: moved }]}
        testID={testID === undefined ? undefined : `${testID}-under`}
      >
        <Pressable
          accessibilityLabel="Borrar"
          accessibilityRole="button"
          // Hidden from screen readers: the row's action says the same.
          importantForAccessibility="no-hide-descendants"
          onPress={onRemove}
          style={styles.action}
          testID={testID === undefined ? undefined : `${testID}-remove`}
        >
          <Glyph color={colors.destructivo} name="trash" size={20} strokeWidth={1.7} />
          <Text tone="destructivo" variant="boton-chico">
            Borrar
          </Text>
        </Pressable>
      </Animated.View>
      <Animated.View
        style={{ transform: [{ translateX: offset }] }}
        testID={testID === undefined ? undefined : `${testID}-content`}
        {...responder.panHandlers}
      >
        <Animated.View
          pointerEvents="none"
          style={[styles.backdrop, { opacity: moved }]}
          testID={testID === undefined ? undefined : `${testID}-backdrop`}
        />
        <RemoveContext.Provider value={onRemove}>{children}</RemoveContext.Provider>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  action: {
    alignItems: "center",
    backgroundColor: colors.surfaceSubtle,
    borderLeftColor: colors.borderSoft,
    borderLeftWidth: 1,
    flex: 1,
    gap: 4,
    justifyContent: "center",
    width: actionWidth,
  },
  // Opaque over the action while the row moves, in the ground's Marfil.
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.surfaceSubtle },
  frame: { overflow: "hidden", position: "relative" },
  under: { bottom: 0, position: "absolute", right: 0, top: 0 },
});
