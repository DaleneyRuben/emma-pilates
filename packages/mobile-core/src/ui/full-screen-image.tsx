import { StatusBar } from "expo-status-bar";
import { type ReactNode, useState } from "react";
import { Image, Modal, Pressable, StyleSheet, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { Line } from "react-native-svg";

import {
  centredAround,
  columnWidth,
  framedAround,
  leastTallWidth,
  noteTop,
  photoTop,
  photoWidth,
  sizeInRoom,
  tallWidth,
  widthOverNote,
} from "./full-screen-image-size";
import { Glyph } from "./glyph";
import { Ground } from "./ground";
import { LineIcon } from "./line-icon";
import { CoveringClock } from "./offline-banner";
import { SmallButton } from "./small-button";
import { useIsTablet } from "./tablet-layout";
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
 * `centred` (follow-up 361) is the client's payment: «Cerrar» as the back
 * control, and the title, `lead` and the note in the middle over the image, on
 * the app's own ground. On a tablet a receipt or an invoice takes all
 * the room the page has for it (STB-011); a QR keeps its size.
 */
export function FullScreenImage({
  aspectRatio = 1,
  banner,
  centred = false,
  footer,
  framed = false,
  label,
  lead,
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
  centred?: boolean;
  footer?: ReactNode;
  framed?: boolean;
  label: string;
  /** With `centred`, between the title and the image. */
  lead?: ReactNode;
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
  const [titleHeight, setTitleHeight] = useState(0);
  // The picture's own proportions, for the frame that has no caller's.
  const [natural, setNatural] = useState<number | null>(null);
  const tablet = useIsTablet();
  const noted = note !== undefined;
  // A QR's view is framed and takes its proportions from its caller: it has no small print to read.
  const qr = framed && onRatio === undefined;
  const inRoom =
    !tablet || !light || qr || (noted && noteHeight === 0)
      ? null
      : sizeInRoom({
          height:
            page.height -
            (noted ? noteHeight : 0) -
            (centred
              ? titleHeight + centredAround
              : (framed ? 4 : 2) * spacing.lg + 2 + (noted ? spacing.lg : 0)),
          ratio: framed ? aspectRatio : natural,
          width: page.width - 2 * (centred ? spacing.xl : spacing.lg) - 2,
        });
  // A very long receipt whole in a page held sideways is too narrow to read: it scrolls.
  const scrolls = tall && inRoom !== null && inRoom.width < leastTallWidth;
  const roomy = scrolls ? null : inRoom;
  const fitted =
    roomy !== null
      ? roomy.width
      : onRatio === undefined
        ? null
        : widthOverNote({
            around: centred ? titleHeight + centredAround : framedAround,
            aspectRatio,
            column: centred
              ? Math.min(photoWidth, page.width - 2 * spacing.xl)
              : Math.min(columnWidth, page.width - 2 * spacing.lg),
            noteHeight,
            page,
            tall,
          });
  // On a tablet a zoomed picture stops at its own sides, as the PDF's pages do.
  const shownWidth = roomy?.width ?? (scrolls ? tallWidth : null);
  const gutter =
    shownWidth === null || page.width === 0 ? 0 : Math.max(0, (page.width - shownWidth) / 2);
  const image =
    uri === null ? null : (
      <Image
        accessibilityLabel={label}
        onLoad={
          onRatio === undefined && (framed || !light)
            ? undefined
            : ({ nativeEvent: { source } }) => {
                if (!(source.width > 0 && source.height > 0)) return;
                const ratio = source.width / source.height;
                setNatural(ratio);
                onRatio?.(ratio);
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
      <View
        style={[
          centred
            ? [styles.centredCard, note === undefined ? styles.qrCard : styles.photoCard]
            : styles.imageCard,
          roomy !== null && { maxWidth: "100%", width: roomy.width },
        ]}
        testID="full-screen-image-card"
      >
        {image}
      </View>
    ) : (
      <View
        style={[
          styles.lightFrame,
          // Its two lines are the frame's: no ground shows beside the picture.
          roomy !== null && { height: roomy.height + 2, maxWidth: "100%", width: roomy.width + 2 },
          roomy !== null && natural !== null && { backgroundColor: colors.card },
        ]}
        testID="full-screen-image-frame"
      >
        {image}
      </View>
    );
  const noteLine =
    note === undefined ? null : (
      <Text
        onLayout={({ nativeEvent }) => setNoteHeight(nativeEvent.layout.height)}
        style={[styles.note, centred && styles.noteOver]}
        tone={light ? "ink" : "onDark"}
        variant="cuerpo"
      >
        {note}
      </Text>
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
            {centred ? (
              <>
                {/* R04: the branch stays on the main screens. */}
                <Ground decoration="none" />
                <Pressable
                  accessibilityLabel="Cerrar"
                  accessibilityRole="button"
                  onPress={onClose}
                  style={styles.closeRow}
                >
                  <View style={styles.closeDisc}>
                    <Glyph color={colors.text} name="cross" size={18} strokeWidth={1.7} />
                  </View>
                  <Text variant="compacto-600">Cerrar</Text>
                </Pressable>
              </>
            ) : (
              <View
                style={light ? styles.lightTopRow : styles.topRow}
                testID="full-screen-image-top"
              >
                {title === undefined ? (
                  <View />
                ) : (
                  <Text
                    accessibilityRole="header"
                    style={styles.title}
                    tone={light ? "ink" : "onDark"}
                    variant={light ? "titulo-pagina" : "titulo-fila"}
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
            )}
            {banner === undefined ? null : <View style={styles.banner}>{banner}</View>}
            <ZoomableView
              gutter={gutter}
              scroll={{
                contentContainerStyle: centred
                  ? styles.centredContent
                  : light
                    ? styles.lightContent
                    : styles.darkContent,
                onLayout: ({ nativeEvent }) => setPage(nativeEvent.layout),
                testID: "full-screen-image-scroll",
              }}
              style={styles.viewer}
              testID="full-screen-image-zoom"
            >
              {centred && title !== undefined ? (
                <Text
                  accessibilityRole="header"
                  onLayout={({ nativeEvent }) => setTitleHeight(nativeEvent.layout.height)}
                  style={[styles.centredText, note === undefined && styles.titleOverLead]}
                  variant={note === undefined ? "titulo-seccion" : "titulo-pagina"}
                >
                  {title}
                </Text>
              ) : null}
              {lead === undefined ? null : <View style={styles.lead}>{lead}</View>}
              {centred ? noteLine : null}
              {framedImage}
              {centred ? null : noteLine}
            </ZoomableView>
            {footer === undefined ? null : (
              <View style={[styles.footer, centred && styles.centredFooter]}>{footer}</View>
            )}
          </SafeAreaView>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  tallImage: { width: tallWidth },
  banner: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  centredContent: {
    alignItems: "center",
    flexGrow: 1,
    paddingBottom: spacing.lg,
    paddingHorizontal: spacing.xl,
  },
  centredCard: { alignItems: "center", backgroundColor: colors.card, marginTop: photoTop },
  centredFooter: {
    alignSelf: "center",
    maxWidth: 568,
    paddingHorizontal: spacing.xl,
    width: "100%",
  },
  // As wide as the page: measured on its own words, Android broke it in two and cut the second line.
  centredText: { alignSelf: "stretch", textAlign: "center" },
  closeDisc: {
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: 18,
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  closeRow: {
    alignItems: "center",
    alignSelf: "flex-start",
    flexDirection: "row",
    gap: spacing.xs,
    marginLeft: spacing.md,
    marginTop: spacing.md,
    minHeight: 44,
    paddingRight: spacing.md,
  },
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
  lead: { marginTop: 12 },
  // The QR at 280 in its white card; her photo has no frame of its own.
  qrCard: { borderRadius: 24, maxWidth: 320, padding: 20, width: "100%" },
  photoCard: { borderRadius: spacing.mdLg, maxWidth: photoWidth, width: "100%" },
  noteOver: { marginTop: noteTop },
  titleOverLead: { marginTop: 14 },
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
