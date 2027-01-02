import { useQueries, useQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { ActivityIndicator, Image, Pressable, StyleSheet, View } from "react-native";

import { Glyph } from "../ui/glyph";
import { QueryFailure } from "../ui/query-failure";
import { Text } from "../ui/text";
import { colors, radii, shadows, spacing } from "../ui/tokens";
import { loadPdfPage, type PdfPage } from "./load-pdf-page";
import {
  pagesBottomPadding,
  useViewerColumn,
  useViewerGutter,
  ViewerFrame,
  viewerGap,
} from "./viewer-frame";
import { ZoomablePages } from "./zoomable-pages";
import type { PagesView } from "../ui/zoom-math";

const pagesLabel = (count: number) => (count === 1 ? "1 página" : `${count} páginas`);

/**
 * Design follow-up 256 § 3 (V-A1, V-A2, V-A3): a PDF invoice's first page
 * like a photo, with «Ver · N páginas»; a tap opens every page in a
 * full-screen viewer on the screens' light ground (follow-up 341a), pinch to
 * zoom, with the app's `footer` (a primary button) under it.
 * `compact` is the Staff app's small thumbnail beside the file's name,
 * 64 wide (E-D27) or 44 with «small» (E-D21a).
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
  compact?: boolean | "small";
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

  // Offline the first page waits, paused, without failing.
  if (first.isError || (first.data === undefined && first.fetchStatus === "paused")) {
    const tile = (
      <>
        <Glyph
          name="document"
          size={compact === "small" ? 20 : compact ? 22 : 40}
          strokeWidth={compact ? 1.2 : 1.7}
        />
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
          style={[
            styles.placeholder,
            compact !== false && styles.compactPage,
            compact === "small" && styles.smallPage,
          ]}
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
          style={[
            styles.placeholder,
            compact !== false && styles.compactPage,
            compact === "small" && styles.smallPage,
          ]}
        >
          {tile}
        </Pressable>
        <ViewerFrame footer={footer} onClose={() => setOpen(false)} title={title} visible={open}>
          <Pageless>{failedNote}</Pageless>
        </ViewerFrame>
      </>
    );
  }

  if (first.data === undefined) {
    return (
      <View
        style={[
          styles.placeholder,
          compact !== false && styles.compactPage,
          compact === "small" && styles.smallPage,
        ]}
      >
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
          compact !== false && styles.compactPage,
          compact === "small" && styles.smallPage,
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
  const [frames, setFrames] = useState<{ y: number; height: number }[]>([]);
  const rest = useQueries({
    queries: Array.from({ length: count - 1 }, (_, index) => ({
      queryKey: [...cacheKey, "pdf-page", index + 2],
      queryFn: () => loadPdfPage(fetcher, pageUrl(index + 2)),
      enabled: visible,
      retry: 1,
    })),
  });
  const pages: (PdfPage | undefined)[] = [first, ...rest.map((query) => query.data)];

  // The page that fills most of what is in view, at any zoom (final round 2,
  // finding 5: a third of the way down kept «1 de 2» over a mostly page 2).
  const onView = (view: PagesView) => {
    setCurrent(Math.min(count, mostInView(view, frames)));
  };

  return (
    <ViewerFrame
      footer={footer}
      onClose={onClose}
      title={`${title} · ${current} de ${count}`}
      visible={visible}
    >
      <Pages onView={onView}>
        {pages.map((page, index) => (
          <View
            key={index}
            onLayout={(event) => {
              const { height, y } = event.nativeEvent.layout;
              setFrames((known) => {
                const next = [...known];
                next[index] = { height, y };
                return next;
              });
            }}
            style={styles.pageFrame}
            testID={`pdf-invoice-page-${index + 1}`}
          >
            {page === undefined &&
            (rest[index - 1]?.isError === true || rest[index - 1]?.fetchStatus === "paused") ? (
              <View style={styles.failedPage}>
                <QueryFailure
                  label="No pudimos mostrar la factura."
                  onRetry={() => void rest[index - 1]?.refetch()}
                  variant="card"
                />
              </View>
            ) : page === undefined ? (
              <View style={styles.pendingPage}>
                <ActivityIndicator color={colors.primary} />
              </View>
            ) : (
              <Image
                accessibilityLabel={`Página ${index + 1} de ${count}`}
                resizeMode="contain"
                source={{ uri: page.uri }}
                style={[styles.page, styles.viewerPage, { aspectRatio: page.aspectRatio }]}
              />
            )}
          </View>
        ))}
      </Pages>
    </ViewerFrame>
  );
}

/** The 1-based page with the most points in `view`; the first when none. */
export function mostInView(
  view: PagesView,
  frames: readonly ({ y: number; height: number } | undefined)[],
): number {
  // A last page shorter than the view counts once the scroll reaches its end.
  const lastIndex = frames.length - 1;
  const last = frames[lastIndex];
  if (last !== undefined && lastIndex > 0 && view.top + view.height >= last.y + last.height) {
    return lastIndex + 1;
  }
  let best = 1;
  let shown = 0;
  frames.forEach((frame, index) => {
    if (frame === undefined) return;
    const overlap =
      Math.min(view.top + view.height, frame.y + frame.height) - Math.max(view.top, frame.y);
    if (overlap > shown) {
      shown = overlap;
      best = index + 1;
    }
  });
  return best;
}

/** E-D29a's note, kept in the frame's column (independent review). */
function Pageless({ children }: { children: string }) {
  const gutter = useViewerGutter();
  return (
    <View style={[styles.pageless, { marginHorizontal: gutter }]} testID="pdf-invoice-pageless">
      <Glyph color={colors.destructivo} name="document" size={56} strokeWidth={1.7} />
      <Text style={styles.pagelessNote} tone="destructivo" variant="titulo-fila">
        {children}
      </Text>
    </View>
  );
}

/** The zoomable pages, padded into the frame's column (final round 2, finding 1). */
function Pages({ children, onView }: { children: ReactNode; onView: (view: PagesView) => void }) {
  const gutter = useViewerGutter();
  const column = useViewerColumn();
  return (
    <ZoomablePages
      column={column}
      contentContainerStyle={styles.pages}
      gutter={gutter}
      onView={onView}
    >
      {children}
    </ZoomablePages>
  );
}

const styles = StyleSheet.create({
  // E-D27: the Staff thumbnail is 64 × 90.
  compactPage: { alignSelf: "auto", borderColor: colors.hairline, width: 64 },
  smallPage: { width: 44 },
  fileName: { textAlign: "center" },
  page: { backgroundColor: colors.white, width: "100%" },
  pageless: {
    alignItems: "center",
    flex: 1,
    gap: spacing.md,
    justifyContent: "center",
    padding: spacing.xl,
  },
  pagelessNote: { maxWidth: 300, textAlign: "center" },
  // Follow-up 341a: a white card with the Rosa arcilla rule and the card shadow.
  // The sentence and its button stand off the page's edges.
  failedPage: { padding: spacing.lg },
  pageFrame: {
    ...shadows.card,
    backgroundColor: colors.card,
    borderColor: colors.borderStrong,
    borderRadius: 8,
    borderWidth: 1,
    width: "100%",
  },
  pages: { gap: viewerGap, paddingBottom: pagesBottomPadding },
  pendingPage: {
    alignItems: "center",
    aspectRatio: 210 / 297,
    justifyContent: "center",
    width: "100%",
  },
  // C17c's etiqueta: solid 600 under the white label, never see-through.
  pill: {
    backgroundColor: colors.primary,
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
  viewerPage: { borderRadius: 7 },
});
