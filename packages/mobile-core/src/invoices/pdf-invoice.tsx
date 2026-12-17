import { useQueries, useQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { ActivityIndicator, Image, Modal, Pressable, StyleSheet, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { Line } from "react-native-svg";

import { Glyph } from "../ui/glyph";
import { LineIcon } from "../ui/line-icon";
import { Text } from "../ui/text";
import { colors, radii, spacing } from "../ui/tokens";
import { loadPdfPage, type PdfPage } from "./load-pdf-page";
import { ZoomablePages } from "./zoomable-pages";
import type { PagesView } from "./zoom-math";

const pagesLabel = (count: number) => (count === 1 ? "1 página" : `${count} páginas`);

/**
 * Design follow-up 256 § 3 (V-A1, V-A2, V-A3): a PDF invoice's first page
 * like a photo, with «Ver · N páginas»; a tap opens every page in a dark
 * full-screen viewer, pinch to zoom, with the app's `footer` under it.
 * `compact` is the Staff app's small thumbnail beside the file's name.
 */
export function PdfInvoice({
  cacheKey,
  compact = false,
  failedNote,
  fetcher,
  fileName,
  footer,
  onOpen,
  onOpenChange,
  open: openGiven,
  pageUrl,
  title = "Factura",
}: {
  cacheKey: readonly unknown[];
  compact?: boolean;
  /** E-D29a: when the pages cannot be drawn, the tile opens a viewer saying this. */
  failedNote?: string;
  fetcher: typeof globalThis.fetch;
  /** Shown with a document glyph when the first page cannot be drawn. */
  fileName: string;
  footer?: ReactNode;
  /** Called when the viewer opens (the client clears a stale download notice). */
  onOpen?: () => void;
  /** With `open`, the caller holds the viewer's state (E-D27's «Ver · N páginas»). */
  onOpenChange?: (open: boolean) => void;
  open?: boolean;
  pageUrl: (page: number) => string;
  /** The viewer's header before the page count (E-D29: the file's name). */
  title?: string;
}) {
  const [ownOpen, setOwnOpen] = useState(false);
  const open = openGiven ?? ownOpen;
  const setOpen = (next: boolean) => {
    if (openGiven === undefined) setOwnOpen(next);
    if (next) onOpen?.();
    onOpenChange?.(next);
  };
  const first = useQuery({
    queryKey: [...cacheKey, "pdf-page", 1],
    queryFn: () => loadPdfPage(fetcher, pageUrl(1)),
    retry: 1,
  });
  const count = first.data?.pageCount ?? 1;

  if (first.isError) {
    const tile = (
      <>
        <Glyph name="document" size={compact ? 22 : 40} strokeWidth={compact ? 1.2 : 1.7} />
        {compact ? null : (
          <Text numberOfLines={2} style={styles.fileName} variant="secundario">
            {fileName}
          </Text>
        )}
      </>
    );
    if (failedNote === undefined) {
      return (
        <View
          accessibilityLabel="Factura en PDF"
          style={[styles.placeholder, compact && styles.compactPage]}
        >
          {tile}
        </View>
      );
    }
    return (
      <>
        <Pressable
          accessibilityLabel="Ver la factura"
          accessibilityRole="button"
          onPress={() => setOpen(true)}
          style={[styles.placeholder, compact && styles.compactPage]}
        >
          {tile}
        </Pressable>
        <ViewerFrame footer={footer} onClose={() => setOpen(false)} title={title} visible={open}>
          <View style={styles.pageless}>
            <Text style={styles.fileName} tone="onDark" variant="cuerpo">
              {failedNote}
            </Text>
          </View>
        </ViewerFrame>
      </>
    );
  }

  if (first.data === undefined) {
    return (
      <View style={[styles.placeholder, compact && styles.compactPage]}>
        <ActivityIndicator accessibilityLabel="Cargando la factura" color={colors.primary} />
      </View>
    );
  }
  return (
    <>
      <Pressable
        accessibilityLabel={`Ver la factura, ${pagesLabel(count)}`}
        accessibilityRole="button"
        onPress={() => setOpen(true)}
        style={({ pressed }) => [
          styles.thumbnail,
          compact && styles.compactPage,
          pressed && styles.pressed,
        ]}
      >
        <Image
          accessibilityLabel="Primera página de la factura"
          resizeMode="contain"
          source={{ uri: first.data.uri }}
          style={[styles.page, { aspectRatio: first.data.aspectRatio }]}
        />
        {compact ? null : (
          <View style={styles.pill} testID="pdf-invoice-pill">
            <Text tone="onDark" variant="pastilla">
              {`Ver · ${pagesLabel(count)}`}
            </Text>
          </View>
        )}
      </Pressable>
      <PdfInvoiceViewer
        cacheKey={cacheKey}
        fetcher={fetcher}
        first={first.data}
        footer={footer}
        key={open ? "open" : "closed"}
        onClose={() => setOpen(false)}
        pageUrl={pageUrl}
        title={title}
        visible={open}
      />
    </>
  );
}

function PdfInvoiceViewer({
  cacheKey,
  fetcher,
  first,
  footer,
  onClose,
  pageUrl,
  title,
  visible,
}: {
  cacheKey: readonly unknown[];
  fetcher: typeof globalThis.fetch;
  first: PdfPage;
  footer?: ReactNode;
  onClose: () => void;
  pageUrl: (page: number) => string;
  title: string;
  visible: boolean;
}) {
  const count = first.pageCount;
  const [current, setCurrent] = useState(1);
  const [offsets, setOffsets] = useState<number[]>([]);
  const rest = useQueries({
    queries: Array.from({ length: count - 1 }, (_, index) => ({
      queryKey: [...cacheKey, "pdf-page", index + 2],
      queryFn: () => loadPdfPage(fetcher, pageUrl(index + 2)),
      enabled: visible,
      retry: 1,
    })),
  });
  const pages: (PdfPage | undefined)[] = [first, ...rest.map((query) => query.data)];

  // The page a third of the way down what is in view, at any zoom.
  const onView = ({ top, height }: PagesView) => {
    const line = top + height / 3;
    const reached = offsets.filter((offset) => offset <= line).length;
    setCurrent(Math.min(count, Math.max(1, reached)));
  };

  return (
    <ViewerFrame
      footer={footer}
      onClose={onClose}
      title={`${title} · ${current} de ${count}`}
      visible={visible}
    >
      <ZoomablePages contentContainerStyle={styles.pages} onView={onView}>
        {pages.map((page, index) => (
          <View
            key={index}
            onLayout={(event) => {
              const y = event.nativeEvent.layout.y;
              setOffsets((known) => {
                const next = [...known];
                next[index] = y;
                return next;
              });
            }}
            style={styles.pageFrame}
            testID={`pdf-invoice-page-${index + 1}`}
          >
            {page === undefined ? (
              <View style={styles.pendingPage}>
                <ActivityIndicator color={colors.white} />
              </View>
            ) : (
              <Image
                accessibilityLabel={`Página ${index + 1} de ${count}`}
                resizeMode="contain"
                source={{ uri: page.uri }}
                style={[styles.page, { aspectRatio: page.aspectRatio }]}
              />
            )}
          </View>
        ))}
      </ZoomablePages>
    </ViewerFrame>
  );
}

/** The dark full-screen frame: the X, the title, the content and the app's footer. */
function ViewerFrame({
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
  return (
    <Modal
      animationType="fade"
      onRequestClose={onClose}
      testID="pdf-invoice-viewer"
      visible={visible}
    >
      <GestureHandlerRootView style={styles.root}>
        <SafeAreaProvider>
          <SafeAreaView style={styles.viewer}>
            <View style={styles.topRow}>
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
              <Text numberOfLines={1} style={styles.title} tone="onDark" variant="titulo-fila">
                {title}
              </Text>
              <View style={styles.close} />
            </View>
            {children}
            {footer === undefined ? null : <View style={styles.footer}>{footer}</View>}
          </SafeAreaView>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  close: { alignItems: "center", height: 44, justifyContent: "center", width: 44 },
  // E-D27: the Staff thumbnail is 64 × 90.
  compactPage: { alignSelf: "auto", borderColor: colors.hairline, width: 64 },
  fileName: { textAlign: "center" },
  footer: { paddingBottom: spacing.lg, paddingHorizontal: spacing.xlSm, paddingTop: spacing.md },
  page: { backgroundColor: colors.white, width: "100%" },
  pageless: { alignItems: "center", flex: 1, justifyContent: "center", padding: spacing.xl },
  pageFrame: { alignSelf: "center", maxWidth: 720, width: "100%" },
  pages: { gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  pendingPage: {
    alignItems: "center",
    aspectRatio: 210 / 297,
    backgroundColor: colors.text,
    justifyContent: "center",
    width: "100%",
  },
  // C17c's etiqueta: solid 600 under the white label, never see-through.
  pill: {
    backgroundColor: colors.emphasis,
    borderRadius: radii.control,
    bottom: spacing.sm,
    height: 24,
    justifyContent: "center",
    paddingHorizontal: spacing.sm,
    position: "absolute",
    right: spacing.sm,
  },
  placeholder: {
    alignItems: "center",
    alignSelf: "center",
    aspectRatio: 210 / 297,
    backgroundColor: colors.white,
    borderColor: colors.borderSoft,
    borderRadius: 8,
    borderWidth: 1,
    gap: spacing.sm,
    justifyContent: "center",
    width: 140,
  },
  pressed: { opacity: 0.8 },
  root: { flex: 1 },
  // C17c: a small page, 140 pt wide, on rosa 100 with a rosa 200 rule.
  thumbnail: {
    alignSelf: "center",
    backgroundColor: colors.hairline,
    borderColor: colors.borderSoft,
    borderRadius: 8,
    borderWidth: 1,
    overflow: "hidden",
    width: 140,
  },
  title: { flex: 1, textAlign: "center" },
  topRow: { alignItems: "center", flexDirection: "row", paddingHorizontal: spacing.sm },
  viewer: { backgroundColor: colors.text, flex: 1 },
});
