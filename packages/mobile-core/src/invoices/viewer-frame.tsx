import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Modal, Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import {
  type EdgeInsets,
  SafeAreaProvider,
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { Line } from "react-native-svg";

import { Ground } from "../ui/ground";
import { LineIcon } from "../ui/line-icon";
import { CoveringClock } from "../ui/offline-banner";
import { useIsTablet } from "../ui/tablet-layout";
import { Text } from "../ui/text";
import { colors, spacing } from "../ui/tokens";

const a4 = 210 / 297;
/** E-D29T: the tablet column in portrait. */
const tabletColumn = 560;
const headerHeight = 44;
const buttonHeight = 52;
/** The 12 pt between the header, the pages and the button, and between pages. */
export const viewerGap = spacing.md;
/** The space under the last page, for its shadow. */
export const pagesBottomPadding = spacing.md;

/**
 * The button stands 16 pt off the bottom edge; a home indicator's inset
 * already does that (the boards' 34 pt), so only the shortfall is added
 * (independent review).
 */
const bottomMargin = (insetBottom: number) => Math.max(0, spacing.lg - insetBottom);

/**
 * Follow-up 341 (C17v, E-D29, E-D29T, E-D29TH, 17Tv): the width the header,
 * the pages and the button share. A phone keeps 16 pt from each edge; a
 * tablet centres 560 pt, narrowed in landscape to an A4 page that fits the
 * height left by the bars, the header and the button.
 */
export function viewerColumnWidth(input: {
  tablet: boolean;
  width: number;
  height: number;
  insets: { top: number; bottom: number };
  footer: boolean;
}): number {
  const phone = input.width - 2 * spacing.lg;
  if (!input.tablet) return phone;
  const pagesHeight =
    input.height -
    input.insets.top -
    input.insets.bottom -
    bottomMargin(input.insets.bottom) -
    headerHeight -
    viewerGap -
    (input.footer ? buttonHeight + viewerGap : 0) -
    // Testeo 2: the pages' own bottom padding, or a page that fits scrolled
    // ~11 pt and a pinch back left it higher than it opened.
    pagesBottomPadding;
  return Math.round(Math.min(tabletColumn, phone, pagesHeight * a4));
}

/**
 * Final round 2, finding 1: the pages area spans the whole safe width, so a
 * zoomed page is never cut at the column; the pages pad themselves back in
 * by this much to sit in the column at 1×.
 */
const ViewerSides = createContext<{ column?: number; gutter: number }>({ gutter: spacing.lg });
export const useViewerGutter = () => useContext(ViewerSides).gutter;
/** The column's width, for pages laid out at it (undefined outside a frame). */
export const useViewerColumn = () => useContext(ViewerSides).column;

/** The full-screen frame: the X, the title, the pages and the app's footer. */
export function ViewerFrame({
  children,
  footer,
  onClose,
  title,
  visible,
}: {
  children: ReactNode;
  footer?: ReactNode;
  onClose: () => void;
  title: string;
  visible: boolean;
}) {
  const tablet = useIsTablet();
  const { height, width } = useWindowDimensions();
  // What the Modal covers, strip included: under the offline strip the screen's
  // own insets leave the top out.
  const outer = useSafeAreaInsets();
  const [device, setDevice] = useState<EdgeInsets | null>(null);
  const insets = device ?? outer;
  const column = viewerColumnWidth({
    tablet,
    width,
    height,
    insets,
    footer: footer !== undefined,
  });
  const gutter = (width - insets.left - insets.right - column) / 2;
  return (
    <Modal
      animationType="fade"
      onRequestClose={onClose}
      // Testeo 2 (iPad): a portrait-only Modal could open laid out for the old orientation.
      supportedOrientations={["portrait", "landscape"]}
      testID="pdf-invoice-viewer"
      visible={visible}
    >
      <GestureHandlerRootView style={styles.root}>
        <SafeAreaProvider>
          {/* The light ground takes the dark status bar (follow-up 341a). */}
          {visible ? <CoveringClock /> : null}
          <ModalInsets onRead={setDevice} />
          <SafeAreaView style={styles.viewer} testID="pdf-invoice-ground">
            {/* C17v, 341a: Marfil with the corner glow. */}
            <Ground decoration="none" />
            <View
              style={[
                styles.column,
                { paddingBottom: bottomMargin(insets.bottom) || undefined, width: column },
              ]}
              testID="pdf-invoice-column"
            >
              <View style={styles.topRow}>
                <Pressable
                  accessibilityLabel="Cerrar"
                  accessibilityRole="button"
                  hitSlop={spacing.md}
                  onPress={onClose}
                  style={styles.close}
                >
                  <LineIcon
                    color={colors.text}
                    size={22}
                    strokeWidth={1.3}
                    testID="pdf-invoice-close-icon"
                  >
                    <Line x1="6" x2="18" y1="6" y2="18" />
                    <Line x1="18" x2="6" y1="6" y2="18" />
                  </LineIcon>
                </Pressable>
                <Text numberOfLines={1} style={styles.title} variant="titulo-fila">
                  {title}
                </Text>
                <View style={styles.close} />
              </View>
              <View
                style={[styles.pagesArea, { marginHorizontal: -gutter }]}
                testID="pdf-invoice-pages-area"
              >
                <ViewerSides.Provider value={{ column, gutter }}>{children}</ViewerSides.Provider>
              </View>
              {footer}
            </View>
          </SafeAreaView>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </Modal>
  );
}

/** Hands the frame the insets of the Modal it opens. */
function ModalInsets({ onRead }: { onRead: (insets: EdgeInsets) => void }) {
  const insets = useSafeAreaInsets();
  useEffect(() => onRead(insets), [insets, onRead]);
  return null;
}

const styles = StyleSheet.create({
  close: { alignItems: "center", height: 44, justifyContent: "center", width: 44 },
  column: { alignSelf: "center", flex: 1, gap: viewerGap },
  pagesArea: { flex: 1 },
  root: { flex: 1 },
  title: { flex: 1, textAlign: "center" },
  topRow: {
    alignItems: "center",
    flexDirection: "row",
    height: headerHeight,
    marginHorizontal: -spacing.sm,
  },
  viewer: { backgroundColor: colors.background, flex: 1 },
});
