import {
  getGetCurrentClientInvoiceFileUrl,
  getGetCurrentClientInvoicePageUrl,
  useListCurrentClientInvoices,
  type ClientInvoiceDto,
} from "@pilates/api-contracts";
import {
  BrandToast,
  colors,
  EmptyState,
  formatBolivianos,
  FormScrollView,
  loadPrivateImageWithRatio,
  NoticeRow,
  PdfInvoice,
  PrimaryButton,
  QueryFailure,
  Screen,
  ScreenTopBar,
  shadows,
  spacing,
  surfaces,
  Text,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { Fragment, useState, type ReactNode } from "react";
import { Image, StyleSheet, View } from "react-native";

import { useClientFetcher } from "../client-fetcher";
import { useBackLabel } from "../ui/back-label";
import { downloadInvoice } from "./invoice-download";
import { invoiceDate } from "./invoice-parts";
import { InvoiceLoading } from "./invoices-loading";
import { useInInvoicePanel } from "./invoice-panel-context";

function Details({ invoice }: { invoice: ClientInvoiceDto }) {
  const rows: [string, string][] = [
    ["Compra", `${invoice.purchaseLabel} · ${formatBolivianos(invoice.amountDueCentavos)}`],
    ["NIT o CI", invoice.invoiceData.taxId],
    ["A nombre de", invoice.invoiceData.name],
  ];
  if (invoice.file !== null) rows.push(["Emitida", invoiceDate(invoice.file.uploadedAt)]);
  if (invoice.voided) rows.push(["Estado", "Pago anulado"]);
  return (
    <View style={styles.card}>
      {rows.map(([label, value], index) => (
        <Fragment key={label}>
          {index === 0 ? null : <View style={styles.hairline} testID="invoice-fact-divider" />}
          <View style={styles.kv} testID="invoice-fact">
            <Text variant="compacto">{label}</Text>
            <Text style={styles.kvValue} variant="compacto-600">
              {value}
            </Text>
          </View>
        </Fragment>
      ))}
    </View>
  );
}

// Follow-up 256 § 3 (verification n.º 45): a PDF shows its first page and
// opens every page in the viewer, whose footer downloads it too.
function Preview({ invoice, footer }: { invoice: ClientInvoiceDto; footer: ReactNode }) {
  const fetcher = useClientFetcher();
  const pdf = invoice.file?.mediaType === "application/pdf";
  const image = useQuery({
    queryKey: ["client-invoice-preview", invoice.paymentId, invoice.file?.uploadedAt],
    queryFn: () =>
      loadPrivateImageWithRatio(fetcher, getGetCurrentClientInvoiceFileUrl(invoice.paymentId)),
    enabled: invoice.file !== null && !pdf,
  });
  if (pdf) {
    return (
      <PdfInvoice
        cacheKey={["client-invoice-pages", invoice.paymentId, invoice.file?.uploadedAt]}
        fetcher={fetcher}
        fileName={invoice.file?.fileName ?? "Factura.pdf"}
        footer={footer}
        pageUrl={(page) => getGetCurrentClientInvoicePageUrl(invoice.paymentId, page)}
      />
    );
  }
  if (image.data == null) return null;
  return (
    <Image
      accessibilityLabel="Vista previa de la factura"
      resizeMode="contain"
      source={{ uri: image.data.uri }}
      style={styles.photo}
    />
  );
}

// FIX-044 (K2/K3 «Abierta»): one invoice, its data, and «Descargar».
export function InvoiceDetailScreen({ route }: { route: { params: { paymentId: string } } }) {
  const navigation = useNavigation<{ goBack: () => void }>();
  const fetcher = useClientFetcher();
  const list = useListCurrentClientInvoices({ fetcher });
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  // FIX-049: where the file went, for the toast: Descargas, or the folder
  // she picked.
  const [saved, setSaved] = useState<string | null>(null);
  // 17T: beside Mis facturas on a tablet the invoice keeps the panel's 24 pt
  // padding, a section title and its footer, with no band of its own.
  const inPanel = useInInvoicePanel();
  // Audit CH-06 (C17c, 17Tc): the back control names Mis facturas or Notificaciones.
  const backLabel = useBackLabel();
  const screenProps = inPanel
    ? { edges: [] as const, style: [styles.screen, styles.panelScreen] }
    : { style: styles.screen };
  const header = inPanel ? (
    <Text accessibilityRole="header" variant="titulo-seccion">
      Factura
    </Text>
  ) : (
    <ScreenTopBar
      backLabel={backLabel}
      fullBleed
      onBack={() => navigation.goBack()}
      title="Factura"
    />
  );

  if (list.isPending) {
    return (
      <Screen {...screenProps}>
        {header}
        <InvoiceLoading />
      </Screen>
    );
  }
  const invoice =
    list.data?.status === 200
      ? list.data.data.items.find((item) => item.paymentId === route.params.paymentId)
      : undefined;
  if (invoice === undefined) {
    return (
      <Screen {...screenProps}>
        {header}
        <QueryFailure label="No pudimos cargar la factura." onRetry={() => void list.refetch()} />
      </Screen>
    );
  }

  if (invoice.file === null) {
    return (
      <Screen {...screenProps}>
        {header}
        <EmptyState
          icon="hourglass"
          message="Te avisamos cuando esté lista."
          title="El estudio está preparando tu factura"
        />
        <Details invoice={invoice} />
      </Screen>
    );
  }
  const file = invoice.file;

  const download = async () => {
    setBusy(true);
    setFailed(false);
    setSaved(null);
    try {
      const outcome = await downloadInvoice({
        fetcher,
        paymentId: invoice.paymentId,
        fileName: file.fileName,
        mediaType: file.mediaType,
      });
      setSaved(
        outcome === "downloads"
          ? "Guardada en Descargas"
          : outcome === "saved"
            ? "Factura guardada"
            : null,
      );
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  const downloadButton = (
    <PrimaryButton busy={busy} label="Descargar" onPress={() => void download()} />
  );

  return (
    <Screen {...screenProps}>
      <FormScrollView
        contentContainerStyle={styles.content}
        footer={
          <View style={[styles.footer, inPanel && styles.panelFooter]} testID="invoice-footer">
            {failed ? (
              <View accessibilityRole="alert">
                <NoticeRow message="No pudimos descargar la factura. Inténtalo de nuevo." />
              </View>
            ) : null}
            {downloadButton}
          </View>
        }
      >
        {header}
        <View style={styles.previewCard}>
          {/* C17v: the viewer's «Descargar» is white on its dark 600 ground. */}
          <Preview
            footer={
              <PrimaryButton
                busy={busy}
                label="Descargar"
                onPress={() => void download()}
                tone="onDark"
              />
            }
            invoice={invoice}
          />
        </View>
        <Details invoice={invoice} />
      </FormScrollView>
      {saved === null ? null : (
        <BrandToast onClose={() => setSaved(null)} style={styles.toast} title={saved} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { ...surfaces.card, overflow: "hidden" },
  content: { gap: spacing.md, paddingBottom: spacing.xl },
  // C17c: «Descargar» on a white panel over the tab bar, the shadow cast up.
  footer: {
    ...shadows.footer,
    backgroundColor: colors.card,
    gap: spacing.sm,
    marginHorizontal: -spacing.lg,
    paddingHorizontal: spacing.xlSm,
    paddingVertical: spacing.mdLg,
  },
  // Audit CH-07 (C17c datos): 14 pt rows, padding 12/14, a hairline inset by 14.
  hairline: { backgroundColor: colors.hairline, height: 1, marginHorizontal: spacing.mdLg },
  kv: {
    flexDirection: "row",
    gap: spacing.md,
    justifyContent: "space-between",
    paddingHorizontal: spacing.mdLg,
    paddingVertical: spacing.md,
  },
  kvValue: { flexShrink: 1, textAlign: "right" },
  panelFooter: {
    marginHorizontal: -spacing.xl,
    paddingBottom: spacing.xlSm,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
  },
  panelScreen: { padding: spacing.xl, paddingBottom: 0 },
  // C17c4: the photo small and whole, 150 × 200 on rosa 100 with a 200 rule.
  photo: {
    alignSelf: "center",
    backgroundColor: colors.hairline,
    borderColor: colors.borderSoft,
    borderRadius: 10,
    borderWidth: 1,
    height: 200,
    width: 150,
  },
  previewCard: { ...surfaces.card, padding: spacing.md },
  screen: { gap: spacing.md },
  toast: { bottom: spacing.xl * 4, left: 0, position: "absolute", right: 0 },
});
