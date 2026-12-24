import { Children, createContext, type ReactNode, useContext } from "react";
import { StyleSheet, useWindowDimensions, View, type ViewStyle } from "react-native";

import { colors, spacing } from "./tokens";

/** Width from which both apps switch to their tablet layouts, in either orientation. */
export const tabletMinimumWidth = 768;

export function useIsTablet(): boolean {
  const { width } = useWindowDimensions();
  return width >= tabletMinimumWidth;
}

/** The tablet's side margin: 32 pt in the redesign (tokens.json «margen-tablet»). */
export const tabletPageMargin = spacing.xxl;

const WideScreensContext = createContext(false);

/**
 * Opts an app's screens into the tablet page (follow-up 289): 40 pt side
 * margins and the header band with its 36 pt title beside the back button.
 * The Client app wraps its navigation in it; without it every screen keeps
 * its phone frame at any width.
 */
export function WideScreens({ children }: { children: ReactNode }) {
  return <WideScreensContext.Provider value>{children}</WideScreensContext.Provider>;
}

/** True on a tablet inside `WideScreens`. */
export function useWideScreen(): boolean {
  const tablet = useIsTablet();
  return useContext(WideScreensContext) && tablet;
}

/** The centred column widths of the tablet boards (README «Client app on tablet»); 1080 is a lying Inicio's greeting. */
export type TabletColumnWidth = 480 | 520 | 560 | 640 | 720 | 1080;

/**
 * A single-purpose screen's centred column on a tablet page (`WideScreens`).
 * On a phone it is a plain stack with the same gap (`phoneGap` when the phone
 * board spaces it otherwise); with no gap it adds nothing, and its children
 * stand in the parent as before. `"full"` spans the page's whole content
 * width (02T's iPad pairs).
 */
export function TabletColumn({
  children,
  gap,
  phoneGap = gap,
  testID = "tablet-column",
  width,
}: {
  children: ReactNode;
  /** The column's own gap; the parent's otherwise stops at the column. */
  gap?: number;
  /** Item 9: the gap off a tablet, when the phone board differs from the tablet's. */
  phoneGap?: number;
  testID?: string;
  width: TabletColumnWidth | "full";
}) {
  const tablet = useWideScreen();
  if (!tablet) {
    if (phoneGap === undefined) return <>{children}</>;
    return (
      <View style={{ gap: phoneGap }} testID={`${testID}-stack`}>
        {children}
      </View>
    );
  }
  return (
    <View style={[styles.column, { gap }, width !== "full" && { maxWidth: width }]} testID={testID}>
      {children}
    </View>
  );
}

/**
 * Two columns side by side on a tablet (16 pt apart, each its own stack):
 * equal halves, a `ratio` of shares (02T's 1.15 : 1), or a 300 pt column and
 * the rest. On a phone the two stacks follow each other in the parent, unchanged.
 */
export function TabletColumns({
  gap = spacing.lg,
  left,
  leftWidth,
  ratio = [1, 1],
  right,
  stackGap = gap,
  testID = "tablet-columns",
}: {
  /** The room between the columns, and inside each unless `stackGap` says otherwise. */
  gap?: number;
  left: ReactNode;
  leftWidth?: 300;
  /** The left and right columns' shares of the width (`leftWidth` wins). */
  ratio?: readonly [number, number];
  right: ReactNode;
  /** The room between the blocks inside each column. */
  stackGap?: number;
  testID?: string;
}) {
  const tablet = useWideScreen();
  if (!tablet) {
    return (
      <>
        {left}
        {right}
      </>
    );
  }
  const leftStyle: ViewStyle =
    leftWidth === undefined ? { flex: ratio[0], minWidth: 0 } : { width: leftWidth };
  return (
    <View style={[styles.columns, { gap }]} testID={testID}>
      {/* A view that goes from 300 pt to a share keeps the 300 as its start in
          React Native and squeezes the other column, so it starts afresh. */}
      <View
        key={leftWidth === undefined ? "share" : "fixed"}
        style={[leftStyle, { gap: stackGap }]}
        testID={`${testID}-left`}
      >
        {left}
      </View>
      <View style={[{ flex: ratio[1], minWidth: 0 }, { gap: stackGap }]} testID={`${testID}-right`}>
        {right}
      </View>
    </View>
  );
}

/**
 * Repeated cards two to a row on a tablet, the last alone on the left; one
 * after another on a phone, unchanged.
 */
export function TabletGrid({
  align = "stretch",
  children,
  gap = spacing.lg,
  testID = "tablet-grid",
}: {
  /** «flex-start» keeps each card's own height beside a taller one (08T). */
  align?: "flex-start" | "stretch";
  children: ReactNode;
  gap?: number;
  testID?: string;
}) {
  const tablet = useWideScreen();
  if (!tablet) return <>{children}</>;
  const items = Children.toArray(children);
  const rows: ReactNode[][] = [];
  for (let index = 0; index < items.length; index += 2) rows.push(items.slice(index, index + 2));
  return (
    <View style={{ gap }} testID={testID}>
      {rows.map((row, index) => (
        <View key={index} style={[styles.row, { alignItems: align, gap }]} testID={`${testID}-row`}>
          {row.map((item, cell) => (
            <View key={cell} style={styles.cell}>
              {item}
            </View>
          ))}
          {row.length === 1 ? <View style={styles.cell} /> : null}
        </View>
      ))}
    </View>
  );
}

/** The `S04` list panel's fixed width on a tablet. */
export const splitListWidth = 392;

/**
 * The tablet's list and detail (the Staff app's `S04`): a fixed 392 pt list
 * panel from the screen's edge, a rule, and the chosen item on the right.
 */
export function SplitPanels({
  detail,
  list,
  ruled = false,
  testID = "split-panels",
}: {
  detail: ReactNode;
  list: ReactNode;
  /** Reservar's line over both panels (03T, 04T). */
  ruled?: boolean;
  testID?: string;
}) {
  // A tablet page's 40 pt margins stop at the panels, which reach the edges.
  const wide = useWideScreen();
  return (
    <View
      style={[styles.split, wide && styles.splitWide, ruled && styles.splitRuled]}
      testID={testID}
    >
      <View style={styles.list} testID={`${testID}-list`}>
        {list}
      </View>
      <View style={styles.detail} testID={`${testID}-detail`}>
        {detail}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cell: { flex: 1, minWidth: 0 },
  column: { alignSelf: "center", width: "100%" },
  columns: { alignItems: "flex-start", flexDirection: "row" },
  detail: { flex: 1, minWidth: 0 },
  list: {
    borderRightColor: colors.borderSoft,
    borderRightWidth: 1,
    width: splitListWidth,
  },
  row: { flexDirection: "row" },
  split: { flex: 1, flexDirection: "row" },
  splitRuled: { borderTopColor: colors.borderSoft, borderTopWidth: 1 },
  splitWide: { marginHorizontal: -tabletPageMargin },
});
