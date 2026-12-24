import { StatusBar } from "expo-status-bar";
import { type ReactNode, useState } from "react";
import { Image, Modal, Pressable, StyleSheet, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { Line } from "react-native-svg";

import { LineIcon } from "./line-icon";
import { CoveringClock } from "./offline-banner";
import { SmallButton } from "./small-button";
import { Text } from "./text";
import { colors, spacing, surfaces } from "./tokens";
import { ZoomableView } from "./zoomable-view";

/**
 * An image over the whole screen, drawn whole and zoomable by a pinch or a
 * double tap the same on iOS and Android (Testeo 2), closed by
 * «Cerrar» or the back gesture. «dark» is the photo viewer of a receipt
 * (S12). «light» is a white page (E-D30): the `titulo-pagina` title and the
 * kit's «Cerrar» outline pill (`boton-chico`, 16 pt ×) on one row, the image
 * filling the page and the `cuerpo` note under it. `framed` (C10a, C10v,
 * E-M09b) lays the light view on Marfil with the image in a white
 * card. `banner` sits under the top row for an action's outcome (MOB-063).
 */
export function FullScreenImage({
  aspectRatio = 1,
  banner,
  footer,
  framed = false,
  label,
  note,
  onClose,
  onRatio,
  title,
  tone = "dark",
  uri,
  visible,
}: {
  aspectRatio?: number;
  banner?: ReactNode;
  footer?: ReactNode;
  framed?: boolean;
  label: string;
  note?: string;
  onClose: () => void;
  /** The picture's own width over height, for a caller that has only its file. */
  onRatio?: (ratio: number) => void;
  title?: string;
  tone?: "dark" | "light";
  uri: string | null;
  visible: boolean;
}) {
  const light = tone === "light";
  const tall = onRatio !== undefined && aspectRatio < 0.7;
  const [page, setPage] = useState({ height: 0, width: 0 });
  const [noteHeight, setNoteHeight] = useState(0);
  const fitted =
    onRatio === undefined ? null : widthOverNote({ aspectRatio, noteHeight, page, tall });
  const image =
    uri === null ? null : (
      <Image
        accessibilityLabel={label}
        onLoad={
          onRatio === undefined
            ? undefined
            : ({ nativeEvent: { source } }) => {
                if (source.width > 0 && source.height > 0) onRatio(source.width / source.height);
              }
        }
        resizeMode="contain"
        source={{ uri }}
        style={
          light
            ? framed
              ? [
                  styles.framedImage,
                  { aspectRatio },
                  tall && styles.tallImage,
                  fitted !== null && { width: fitted },
                ]
              : styles.lightImage
            : styles.darkImage
        }
      />
    );
  // Testeo 2: the light photo's 480 pt column is a frame around it; on the
  // image itself «max 480» left its height to the screen's width.
  const framedImage =
    image === null || !light ? (
      image
    ) : framed ? (
      <View style={styles.imageCard} testID="full-screen-image-card">
        {image}
      </View>
    ) : (
      <View style={styles.lightFrame} testID="full-screen-image-frame">
        {image}
      </View>
    );

  return (
    <Modal
      animationType="fade"
      onRequestClose={onClose}
      // Testeo 2 (iPad): a portrait-only Modal could open laid out for the old orientation.
      supportedOrientations={["portrait", "landscape"]}
      testID="full-screen-image"
      visible={visible && uri !== null}
    >
      {/* A Modal is its own window on Android: the zoom's gestures need a root in it. */}
      <GestureHandlerRootView style={styles.viewer}>
        <SafeAreaProvider>
          {!visible || uri === null ? null : light ? (
            <CoveringClock />
          ) : (
            <StatusBar style="light" />
          )}
          <SafeAreaView
            style={[
              styles.viewer,
              light ? (framed ? styles.framedViewer : styles.lightViewer) : styles.darkViewer,
            ]}
            testID="full-screen-image-page"
          >
            <View style={light ? styles.lightTopRow : styles.topRow} testID="full-screen-image-top">
              {title === undefined ? (
                <View />
              ) : (
                <Text
                  accessibilityRole="header"
                  style={styles.title}
                  tone={light ? "ink" : "onDark"}
                  variant={light ? "titulo-pagina" : "titulo-regla"}
                >
                  {title}
                </Text>
              )}
              {light ? (
                <SmallButton
                  icon="cross"
                  label="Cerrar"
                  onPress={onClose}
                  style={styles.lightClose}
                />
              ) : (
                <Pressable
                  accessibilityLabel="Cerrar"
                  accessibilityRole="button"
                  hitSlop={spacing.md}
                  onPress={onClose}
                  style={styles.close}
                >
                  <LineIcon color={colors.white} size={22} strokeWidth={1.3}>
                    <Line x1="6" x2="18" y1="6" y2="18" />
                    <Line x1="18" x2="6" y1="6" y2="18" />
                  </LineIcon>
                </Pressable>
              )}
            </View>
            {banner === undefined ? null : <View style={styles.banner}>{banner}</View>}
            <ZoomableView
              scroll={{
                contentContainerStyle: light ? styles.lightContent : styles.darkContent,
                onLayout: ({ nativeEvent }) => setPage(nativeEvent.layout),
                testID: "full-screen-image-scroll",
              }}
              style={styles.viewer}
              testID="full-screen-image-zoom"
            >
              {framedImage}
              {note === undefined ? null : (
                <Text
                  onLayout={({ nativeEvent }) => setNoteHeight(nativeEvent.layout.height)}
                  style={styles.note}
                  tone={light ? "ink" : "onDark"}
                  variant="cuerpo"
                >
                  {note}
                </Text>
              )}
            </ZoomableView>
            {footer === undefined ? null : <View style={styles.footer}>{footer}</View>}
          </SafeAreaView>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </Modal>
  );
}

/** The phone column a framed picture keeps on a tablet. */
const columnWidth = 480;
/** C10v: 236 wide, so a phone screenshot shows whole over its note. */
const tallWidth = 236;

/**
 * 5-14: on a tablet held sideways a receipt pushed its note under the button,
 * so it narrows until both fit. Null where it already fits, and where fitting
 * it would take more than a quarter of its width: there the page scrolls.
 */
function widthOverNote({
  aspectRatio,
  noteHeight,
  page,
  tall,
}: {
  aspectRatio: number;
  noteHeight: number;
  page: { height: number; width: number };
  tall: boolean;
}): number | null {
  if (page.height === 0 || noteHeight === 0) return null;
  const drawn = tall ? tallWidth : Math.min(columnWidth, page.width - 2 * spacing.lg);
  // The page's own padding, the card's padding and lines, and the gap over the note.
  const around = 5 * spacing.lg + 2;
  const fits = (page.height - around - noteHeight) * aspectRatio;
  return fits < drawn && fits >= drawn * 0.75 ? fits : null;
}

const styles = StyleSheet.create({
  tallImage: { width: tallWidth },
  banner: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  close: {
    alignItems: "center",
    height: 44,
    justifyContent: "center",
    width: 44,
  },
  darkContent: { flexGrow: 1 },
  darkImage: { height: "100%", width: "100%" },
  darkViewer: { backgroundColor: colors.text },
  footer: { paddingBottom: spacing.xl, paddingHorizontal: spacing.lg },
  // The image in its white card, the card at the 480 pt phone column.
  framedImage: { borderRadius: spacing.mdLg, width: "100%" },
  framedViewer: { backgroundColor: colors.background },
  imageCard: {
    ...surfaces.card,
    alignItems: "center",
    maxWidth: columnWidth,
    paddingHorizontal: 0,
    paddingVertical: spacing.lg,
    width: "100%",
  },
  lightClose: { alignSelf: "center", flexShrink: 0 },
  lightContent: {
    alignItems: "center",
    flexGrow: 1,
    gap: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
  },
  // E-D30: a ruled box, the picture whole inside it; a phone column on a tablet.
  lightFrame: {
    backgroundColor: colors.secondaryTint,
    borderColor: colors.hairline,
    borderRadius: spacing.lg,
    borderWidth: 1,
    height: 420,
    maxWidth: 480,
    overflow: "hidden",
    width: "100%",
  },
  lightImage: { height: "100%", width: "100%" },
  lightTopRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  lightViewer: { backgroundColor: colors.card },
  note: { alignSelf: "center", maxWidth: 300, textAlign: "center" },
  title: { flex: 1 },
  topRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingLeft: spacing.xlSm,
    paddingRight: spacing.lg,
  },
  viewer: { flex: 1 },
});
