import {
  cloneElement,
  createContext,
  type ReactNode,
  type Ref,
  type RefObject,
  useContext,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  type Animated,
  Platform,
  ScrollView,
  type ScrollViewProps,
  type StyleProp,
  StyleSheet,
  View,
  type ViewStyle,
} from "react-native";
import {
  type Edge,
  SafeAreaInsetsContext,
  SafeAreaView,
  type SafeAreaViewProps,
} from "react-native-safe-area-context";

import {
  floatingTabBarClearance,
  floatingTabBarTop,
  tabBarNoticeGap,
  useNoticeOverTabBar,
} from "./floating-tab-bar";
import { Ground, type GroundBranch, type GroundDecoration } from "./ground";
import {
  createNoticeStore,
  LiftedNotices,
  type NoticeStore,
  OuterNoticesContext,
} from "./notice-layer";
import { NoticeRoom, useEndOverNotice, useNoticeRoom } from "./notice-room";
import { tabletPageMargin, useWideScreen } from "./tablet-layout";
import { colors, spacing } from "./tokens";

const allEdges: readonly Edge[] = ["top", "right", "bottom", "left"];
const tabEdges: readonly Edge[] = ["top", "right", "left"];

const InsideTabBarContext = createContext(false);

// FIX-023: the tab bar covers the bottom safe area, so the apps wrap every
// tab screen in this to keep Screen from adding it a second time. Since the
// redesign the bar floats over the screen, which keeps room for it instead.
export function InsideTabBar({ children }: { children: ReactNode }) {
  return <InsideTabBarContext.Provider value>{children}</InsideTabBarContext.Provider>;
}

// The notices of the screen around, for the screens nested in it.
const NoticesContext = createContext<NoticeStore | null>(null);

const TabRootContext = createContext(false);

/**
 * The root screen of a tab's stack. Only there, and on a sign-in page with no
 * back control, does the ground draw the branch top right by itself; a pushed
 * screen or a form leaves it out (redesign batch 2, audit row 19, kit
 * `deco: 'none'`) unless its board draws it and it asks for it (`decoration`).
 */
export function TabRoot({ children }: { children: ReactNode }) {
  return <TabRootContext.Provider value>{children}</TabRootContext.Provider>;
}

/**
 * What a header band needs to reach the screen's edges (Rosa Emma): the
 * screen's own view, and how far its content starts from its top-left corner.
 */
export type ScreenFrame = {
  ref: RefObject<View | null>;
  /** The screen's top padding plus the top safe area it keeps. */
  top: number;
  left: number;
  /**
   * How far the screen's content stops above its foot for the floating tab
   * bar: the bar's room and the screen's own bottom padding, which a scroll
   * view reaches through with `useFootScroll`. Zero where no bar floats.
   */
  bottom: number;
  /**
   * The same on a task, where no bar floats: the bottom safe area the screen
   * keeps and its own bottom padding. Zero on a tab screen, and where a footer
   * panel owns the foot.
   */
  taskBottom: number;
  /** How many times the screen changed its width (a turned tablet). */
  turns?: number;
};

export const ScreenFrameContext = createContext<ScreenFrame | null>(null);

function paddingOf(
  style: SafeAreaViewProps["style"],
  side: "Bottom" | "Left" | "Top",
  fallback: number,
): number {
  const flat: ViewStyle = StyleSheet.flatten([styles.screen, style]) ?? {};
  const axis = side === "Left" ? flat.paddingHorizontal : flat.paddingVertical;
  const value = flat[`padding${side}`] ?? axis ?? flat.padding ?? fallback;
  return typeof value === "number" ? value : fallback;
}

function setsSidePadding(style: SafeAreaViewProps["style"]): boolean {
  const flat: ViewStyle = StyleSheet.flatten(style) ?? {};
  return [
    flat.padding,
    flat.paddingHorizontal,
    flat.paddingLeft,
    flat.paddingRight,
    flat.paddingStart,
    flat.paddingEnd,
  ].some((value) => value !== undefined);
}

function keepsEdge(edges: SafeAreaViewProps["edges"], edge: "bottom" | "top"): boolean {
  if (edges === undefined) return true;
  if (Array.isArray(edges)) return edges.includes(edge);
  const mode = (edges as Record<string, string | undefined>)[edge];
  return mode !== undefined && mode !== "off";
}

export type ScreenProps = SafeAreaViewProps & {
  /** Where the branch stands, for a screen whose own drawing needs the room. */
  branch?: GroundBranch;
  /** The drawing top right of the ground; by default the branch on a tab's root, none elsewhere. */
  decoration?: GroundDecoration;
  /** The list's scroll, for a drawing that moves up with it (CLI-039). */
  scrollY?: Animated.Value;
};

export function Screen({
  branch,
  children,
  decoration,
  edges,
  onLayout,
  scrollY,
  style,
  ...props
}: ScreenProps) {
  const insideTabBar = useContext(InsideTabBarContext);
  const tabRoot = useContext(TabRootContext);
  // A screen inside another one (the iPad's client file beside the search)
  // starts at its parent's content: its band reaches up through the parent's
  // top padding instead of a safe area it does not overlap.
  const parent = useContext(ScreenFrameContext);
  // A notice raised in that inner screen stands on this one (E-C20T).
  const outerNotices = useContext(NoticesContext);
  const [ownNotices] = useState(createNoticeStore);
  const nested = parent !== null;
  const notices = nested ? outerNotices : ownNotices;
  // The recovery screen can stand above the app's safe area provider.
  const insetTop = useContext(SafeAreaInsetsContext)?.top ?? 0;
  const insetBottom = useContext(SafeAreaInsetsContext)?.bottom ?? 0;
  const setBottom = StyleSheet.flatten(style)?.paddingBottom;
  const ownBottom = typeof setBottom === "number" ? setBottom : 0;
  const ref = useRef<View>(null);
  const chosen = edges ?? (insideTabBar ? tabEdges : allEdges);
  // Follow-up 289: a tablet page keeps 40 pt side margins.
  // A screen that sets its own side padding (the sign-in sheet) keeps it.
  const wide = useWideScreen() && !setsSidePadding(style);
  const wideStyle = wide ? { paddingHorizontal: tabletPageMargin } : undefined;
  const left = paddingOf([style, wideStyle], "Left", spacing.lg);
  const reach = parent !== null ? parent.top : keepsEdge(chosen, "top") ? insetTop : 0;
  const top = paddingOf(style, "Top", spacing.lg) + reach;
  // The bar's room this screen keeps, or, nested in a screen that keeps it,
  // the parent's room and this screen's own bottom padding inside it.
  const barRoom = insideTabBar && parent === null ? floatingTabBarClearance(insetBottom) : 0;
  const padding = paddingOf(style, "Bottom", spacing.lg);
  const bottom =
    barRoom > 0
      ? barRoom + ownBottom
      : parent !== null && parent.bottom > 0
        ? parent.bottom + padding
        : 0;
  // A task's room, or, nested in one, the parent's and this screen's padding.
  const taskBottom =
    parent === null
      ? insideTabBar
        ? 0
        : padding + (keepsEdge(chosen, "bottom") ? insetBottom : 0)
      : parent.taskBottom > 0
        ? parent.taskBottom + padding
        : 0;
  const lastWidth = useRef(0);
  const [turns, setTurns] = useState(0);
  const frame = useMemo<ScreenFrame>(
    () => ({ bottom, left, ref, taskBottom, top, turns }),
    [bottom, left, taskBottom, top, turns],
  );

  return (
    <ScreenFrameContext.Provider value={frame}>
      <SafeAreaView
        {...props}
        edges={chosen}
        onLayout={(event) => {
          onLayout?.(event);
          const { width } = event.nativeEvent.layout;
          if (lastWidth.current > 0 && lastWidth.current !== width) setTurns((count) => count + 1);
          lastWidth.current = width;
        }}
        ref={ref}
        style={[
          styles.screen,
          parent !== null && styles.nested,
          style,
          wideStyle,
          // The floating bar's room comes on top of the screen's own bottom
          // padding, whatever the screen sets; a nested screen sits inside
          // its parent's, which keeps that room already.
          barRoom > 0 && { paddingBottom: barRoom + ownBottom },
        ]}
      >
        {/* A screen nested in another (the iPad's client file) stands on its parent's ground. */}
        {parent === null ? (
          <Ground
            branch={branch}
            decoration={decoration ?? (tabRoot ? "rama" : "none")}
            scrollY={scrollY}
          />
        ) : null}
        <NoticeRoom>
          <NoticesContext.Provider value={notices}>
            <OuterNoticesContext.Provider value={nested ? notices : null}>
              {children}
            </OuterNoticesContext.Provider>
          </NoticesContext.Provider>
          {nested ? null : <LiftedNotices store={ownNotices} />}
        </NoticeRoom>
      </SafeAreaView>
    </ScreenFrameContext.Provider>
  );
}

/**
 * For a scroll view that holds the header band, so the band reaches the
 * screen's top and side edges as the boards draw it. iOS lets the band
 * overflow the scroll view; Android clips whatever overflows a scroll view,
 * so there the scroll view itself reaches the edges and pads its content back.
 */
export function useBandScroll(): {
  contentContainerStyle: ViewStyle;
  refreshOffset: number;
  style: ViewStyle;
} {
  const frame = useContext(ScreenFrameContext);
  if (frame === null) return { contentContainerStyle: {}, refreshOffset: 0, style: {} };
  if (Platform.OS !== "android") {
    return { contentContainerStyle: {}, refreshOffset: 0, style: { overflow: "visible" } };
  }
  return {
    contentContainerStyle: { paddingHorizontal: frame.left, paddingTop: frame.top },
    refreshOffset: frame.top,
    style: { marginHorizontal: -frame.left, marginTop: -frame.top },
  };
}

/**
 * Rule 4: nothing scrolls under the status bar. Over a scroll whose band
 * reaches the top edge, the ground's colour covers the status bar once the
 * content has moved (audit row 16, «Crea tu cuenta»); at rest the ground and
 * its drawing show there as the boards draw them.
 */
export function StatusVeil({
  onScreen = false,
  visible,
}: {
  /** It is the screen's own child, placed from the screen's corner instead of its content's. */
  onScreen?: boolean;
  visible: boolean;
}) {
  const frame = useContext(ScreenFrameContext);
  const insetTop = useContext(SafeAreaInsetsContext)?.top ?? 0;
  if (!visible || frame === null || insetTop === 0) return null;
  return (
    <View
      pointerEvents="none"
      style={[
        styles.veil,
        { height: insetTop },
        onScreen
          ? { left: 0, right: 0, top: 0 }
          : { left: -frame.left, right: -frame.left, top: -frame.top },
      ]}
      testID="status-veil"
    />
  );
}

const styles = StyleSheet.create({
  nested: { backgroundColor: "transparent" },
  veil: { backgroundColor: colors.surface, position: "absolute", zIndex: 1 },
  screen: {
    backgroundColor: colors.surface,
    flex: 1,
    padding: spacing.lg,
  },
});

export type FootScroll = {
  contentContainerStyle: StyleProp<ViewStyle>;
  style: StyleProp<ViewStyle>;
};

function bottomPaddingOf(style: StyleProp<ViewStyle>): number {
  const flat: ViewStyle = StyleSheet.flatten(style) ?? {};
  const value = flat.paddingBottom ?? flat.paddingVertical ?? flat.padding ?? 0;
  return typeof value === "number" ? value : 0;
}

/**
 * For a scroll view that ends a screen: it runs to the screen's foot instead
 * of stopping above it with a hard cut. On a tab screen that is under the fade
 * and the floating capsule; on a task, under the phone's own bottom edge. Its
 * content still ends with that room, so its last row scrolls clear of it.
 * Spread the result on the scroll view, or put its `style` on the wrapper that
 * reaches the foot. What stands under the scroll must not use it.
 */
export function useFootScroll({
  contentContainerStyle,
  style,
}: {
  contentContainerStyle?: StyleProp<ViewStyle>;
  style?: StyleProp<ViewStyle>;
} = {}): FootScroll {
  const frame = useContext(ScreenFrameContext);
  // While a notice stands over the foot, the last row scrolls clear of it too.
  const notice = useNoticeRoom();
  const bottom = frame === null ? 0 : frame.bottom + frame.taskBottom;
  if (bottom + notice === 0) return { contentContainerStyle, style };
  return {
    contentContainerStyle: [
      contentContainerStyle,
      { paddingBottom: bottomPaddingOf(contentContainerStyle) + bottom + notice },
    ],
    style: [style, { marginBottom: -bottom }],
  };
}

/**
 * A screen's scroll view whose content starts with the header band. Once it
 * moves, the veil keeps its greeting from passing under the status bar.
 */
export function BandScrollView({
  contentContainerStyle,
  onScroll,
  ref,
  refreshControl,
  style,
  ...props
}: ScrollViewProps & { ref?: Ref<ScrollView> }) {
  const [scrolled, setScrolled] = useState(false);
  const bleed = useBandScroll();
  const foot = useFootScroll({
    contentContainerStyle: [bleed.contentContainerStyle, contentContainerStyle],
    style: [bleed.style, style],
  });
  const scroller = useRef<ScrollView>(null);
  useImperativeHandle(ref, () => scroller.current as ScrollView, []);
  const end = useEndOverNotice(scroller, {
    ...props,
    onScroll: (event) => {
      setScrolled(event.nativeEvent.contentOffset.y > 0);
      onScroll?.(event);
    },
  });
  return (
    <>
      <ScrollView
        showsVerticalScrollIndicator={false}
        {...props}
        {...end}
        contentContainerStyle={foot.contentContainerStyle}
        refreshControl={
          // The pull spinner starts under the status bar, not behind it.
          refreshControl === undefined || bleed.refreshOffset === 0
            ? refreshControl
            : cloneElement(refreshControl, { progressViewOffset: bleed.refreshOffset })
        }
        ref={scroller}
        style={foot.style}
      />
      <StatusVeil onScreen visible={scrolled} />
    </>
  );
}

/**
 * Where a brief notice stands over the screen's foot: 16 pt above the floating
 * tab bar on a tab screen (C05g, C05g3, E-D01d), whose fade then steps under
 * it; elsewhere 16 pt above the phone's own bottom bar. Call it from the notice while it shows.
 */
export function useNoticeBottom(): number {
  const insideTabBar = useContext(InsideTabBarContext);
  const insetBottom = useContext(SafeAreaInsetsContext)?.bottom ?? 0;
  useNoticeOverTabBar(insideTabBar);
  return insideTabBar ? floatingTabBarTop(insetBottom) + tabBarNoticeGap : insetBottom + spacing.lg;
}
