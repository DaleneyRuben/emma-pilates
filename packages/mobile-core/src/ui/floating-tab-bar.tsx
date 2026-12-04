import { CommonActions, NavigationContext } from "@react-navigation/native";
import { type ReactNode, useCallback, useContext, useEffect, useSyncExternalStore } from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";

import { useIsTablet } from "./tablet-layout";
import { Text } from "./text";
import { colors, rosa, shadows, spacing } from "./tokens";

type TabOptions = {
  tabBarAccessibilityLabel?: string;
  tabBarButtonTestID?: string;
  tabBarIcon?: (props: { color: string; focused: boolean; size: number }) => ReactNode;
  tabBarStyle?: unknown;
  title?: string;
};

type TabRoute = { key: string; name: string; params?: object };

/** The part of React Navigation's `BottomTabBarProps` the bar reads. */
export type FloatingTabBarProps = {
  descriptors: Record<string, { options: TabOptions }>;
  insets: { bottom: number };
  // Method shorthand: React Navigation's own emit is generic over its events.
  navigation: {
    dispatch(action: ReturnType<typeof CommonActions.navigate> & { target?: string }): void;
    emit(event: {
      canPreventDefault?: true;
      target: string;
      type: "tabLongPress" | "tabPress";
    }): object;
  };
  state: { index: number; key: string; routes: readonly TabRoute[] };
};

/** The capsule's width on a tablet (tokens.json «barra-de-pestanas»). */
export const tabletTabBarWidth = 460;

const capsuleHeight = 68;
// The fade starts this far above the capsule (kit: a 126 fade under a bar
// whose top stands 90 over the foot).
const fadeOverCapsule = 42;

// The capsule sits 22 pt over the screen's foot on the boards, clear of the
// iOS home indicator on a phone and on an iPad; Android keeps the whole
// gesture area and 4 pt more.
function bottomRoom(bottomInset: number) {
  if (Platform.OS === "android") return bottomInset + spacing.xs;
  return Math.max(bottomInset - spacing.md, 22);
}

/** How far the capsule's top stands above the screen's foot. */
export function floatingTabBarTop(bottomInset: number) {
  return bottomRoom(bottomInset) + capsuleHeight;
}

/** C05g, C05g3, E-D01d: a toast stands this far over the capsule. */
export const tabBarNoticeGap = spacing.lg;

// While a toast stands over the bar the fade ends under it, so the toast
// stays solid rosa profundo instead of fading into the ground.
let notices = 0;
const noticeListeners = new Set<() => void>();
const subscribeNotices = (listener: () => void) => {
  noticeListeners.add(listener);
  return () => noticeListeners.delete(listener);
};

// A toast stays mounted on a tab or screen the person left (an UndoToast's
// 5 s): only the one in view counts. Outside a navigator it is always in view.
function useInView() {
  const navigation = useContext(NavigationContext);
  const subscribe = useCallback(
    (listener: () => void) => {
      if (navigation === undefined) return () => undefined;
      const offFocus = navigation.addListener("focus", listener);
      const offBlur = navigation.addListener("blur", listener);
      return () => {
        offFocus();
        offBlur();
      };
    },
    [navigation],
  );
  return useSyncExternalStore(subscribe, () => navigation?.isFocused() ?? true);
}

/** While `active`, a toast stands over the floating bar and the fade steps under it. */
export function useNoticeOverTabBar(active: boolean) {
  const shown = useInView() && active;
  useEffect(() => {
    if (!shown) return undefined;
    notices += 1;
    noticeListeners.forEach((listener) => listener());
    return () => {
      notices -= 1;
      noticeListeners.forEach((listener) => listener());
    };
  }, [shown]);
}

/**
 * The room a tab screen keeps at its foot (kit `shell.cjs`: 132 on a phone):
 * the capsule, and the fade over it, so the ground runs under the bar and
 * nothing the screen shows hides behind it.
 */
export function floatingTabBarClearance(bottomInset: number) {
  return floatingTabBarTop(bottomInset) + fadeOverCapsule;
}

/**
 * The tab bar of both apps in the redesign (rule 5, kit `tabBar`): a white
 * floating capsule, a label on every tab, the open tab's icon in a filled 600
 * disc. Tabs share the width by content so five staff tabs keep «Para
 * contactar» whole. It hides while a task's `tabBarStyle` says `display: none`.
 */
export function FloatingTabBar({ descriptors, insets, navigation, state }: FloatingTabBarProps) {
  const tablet = useIsTablet();
  const noticeShown = useSyncExternalStore(subscribeNotices, () => notices > 0);
  const focusedOptions = descriptors[state.routes[state.index]!.key]!.options;
  const hidden = (focusedOptions.tabBarStyle as { display?: string } | undefined)?.display;
  if (hidden === "none") return null;

  return (
    // The area floats over the screen's own ground; only the capsule takes touches.
    <View
      pointerEvents="box-none"
      style={[styles.area, { paddingBottom: bottomRoom(insets.bottom) }]}
      testID="floating-tab-bar-area"
    >
      {/* Rule 5: a fade of the ground under the capsule, so content ends softly instead of showing round it. */}
      <View
        pointerEvents="none"
        style={[
          styles.fade,
          noticeShown && { height: floatingTabBarTop(insets.bottom) + tabBarNoticeGap },
        ]}
        testID="floating-tab-bar-fade"
      />
      <View
        accessibilityRole="tablist"
        style={[styles.bar, tablet && styles.tablet]}
        testID="floating-tab-bar"
      >
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key]!;
          const focused = state.index === index;
          const onPress = () => {
            const event = navigation.emit({
              canPreventDefault: true,
              target: route.key,
              type: "tabPress",
            });
            const prevented = "defaultPrevented" in event && event.defaultPrevented === true;
            if (!focused && !prevented) {
              navigation.dispatch({
                ...CommonActions.navigate(route.name, route.params),
                target: state.key,
              });
            }
          };
          const icon = options.tabBarIcon?.({
            // React Navigation's icon contract names the tint `color`.
            // eslint-disable-next-line no-restricted-syntax
            color: focused ? colors.onPrimary : colors.text,
            focused,
            size: focused ? 20 : 22,
          });
          return (
            <Pressable
              accessibilityLabel={options.tabBarAccessibilityLabel}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              key={route.key}
              onLongPress={() => navigation.emit({ target: route.key, type: "tabLongPress" })}
              onPress={onPress}
              style={styles.tab}
              testID={options.tabBarButtonTestID}
            >
              {focused ? (
                <View style={styles.disc} testID="open-tab-disc">
                  {icon}
                </View>
              ) : (
                icon
              )}
              <Text numberOfLines={1} variant={focused ? "pastilla" : "pestana"}>
                {options.title ?? route.name}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  area: {
    bottom: 0,
    left: 0,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    position: "absolute",
    right: 0,
  },
  bar: {
    ...shadows.floating,
    alignItems: "center",
    backgroundColor: colors.card,
    borderColor: rosa[100],
    borderRadius: 34,
    borderWidth: 1,
    flexDirection: "row",
    minHeight: capsuleHeight,
    paddingHorizontal: spacing.xs,
  },
  fade: {
    bottom: 0,
    experimental_backgroundImage: `linear-gradient(to top, ${colors.background} 55%, rgba(254, 246, 242, 0) 100%)`,
    height: 126,
    left: 0,
    position: "absolute",
    right: 0,
  },
  // The open tab's disc rises 6 pt so its label lines up with the others'.
  disc: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: 18,
    height: 36,
    justifyContent: "center",
    marginTop: -6,
    width: 36,
  },
  tab: {
    alignItems: "center",
    flexBasis: "auto",
    flexGrow: 1,
    flexShrink: 1,
    gap: 3,
    justifyContent: "center",
    minHeight: 56,
    paddingHorizontal: spacing.xxs,
  },
  tablet: { alignSelf: "center", width: tabletTabBarWidth },
});
