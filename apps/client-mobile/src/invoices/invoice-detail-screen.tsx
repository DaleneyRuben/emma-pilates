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
  RemoteImageFrame,
  Screen,
  ScreenTopBar,
  spacing,
  surfaces,
  TabletColumn,
  Text,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";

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
    <View style={styles.card} testID="invoice-details">
      {rows.map(([label, value]) => (
        <View key={label} style={styles.kv} testID="invoice-fact">
          <Text variant="compacto">{label}</Text>
          <Text style={styles.kvValue} variant="compacto-600">
            {value}
          </Text>
        </View>
      ))}
    </View>
  );
}

// Follow-up 256 § 3 (verification n.º 45): a PDF shows its first page and
// opens every page in the viewer, whose footer downloads it too.
function Preview({
  invoice,
  footer,
  onOpen,
}: {
  invoice: ClientInvoiceDto;
  footer: ReactNode;
  onOpen: () => void;
}) {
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
        onOpen={onOpen}
        pageUrl={(page) => getGetCurrentClientInvoicePageUrl(invoice.paymentId, page)}
      />
    );
  }
  if (invoice.file === null) return null;
  // Follow-up 325: the photo's box keeps its size while it loads.
  return (
    <RemoteImageFrame
      accessibilityLabel="Vista previa de la factura"
      failed={image.isError || image.data === null}
      failureLabel="No pudimos mostrar la factura."
      height={200}
      onRetry={() => void image.refetch()}
      style={styles.photo}
      testID="invoice-photo"
      uri={image.data?.uri}
      width={150}
    />
  );
}

/** CLI-001: the title, the rows and «Descargar» share one column on a tablet; a panel is one already. */
const columnWidth = 520;

function InvoiceColumn({ children }: { children: ReactNode }) {
  const inPanel = useInInvoicePanel();
  return inPanel ? (
    <>{children}</>
  ) : (
    <TabletColumn gap={spacing.md} width={columnWidth}>
      {children}
    </TabletColumn>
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
      tabletWidth={columnWidth}
      title="Factura"
    />
  );

  if (list.isPending) {
    return (
      <Screen {...screenProps}>
        {header}
        <InvoiceColumn>
          <InvoiceLoading />
        </InvoiceColumn>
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
        <EmptyState icon="hourglass" title="El estudio está preparando tu factura" />
        <InvoiceColumn>
          <Details invoice={invoice} />
        </InvoiceColumn>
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

  const failedNotice = failed ? (
    <View accessibilityRole="alert">
      <NoticeRow danger message="No pudimos descargar la factura. Inténtalo de nuevo." />
    </View>
  ) : null;
  const downloadButton = (
    <PrimaryButton busy={busy} label="Descargar" onPress={() => void download()} />
  );

  return (
    <Screen {...screenProps}>
      <FormScrollView contentContainerStyle={styles.content}>
        {header}
        <InvoiceColumn>
          <View style={styles.previewCard} testID="invoice-preview-card">
            {/* C17v (follow-up 341a): the viewer's «Descargar» is the standard
              primary button on its light ground. */}
            <Preview
              // 1-89: the viewer covers the screen, so it says how the download ended.
              footer={
                <View style={styles.actions}>
                  {failedNotice}
                  {saved === null ? null : (
                    <BrandToast inline onClose={() => setSaved(null)} title={saved} />
                  )}
                  {downloadButton}
                </View>
              }
              invoice={invoice}
              // Tester item 5: the failure notice belongs to the last try.
              onOpen={() => setFailed(false)}
            />
          </View>
          <Details invoice={invoice} />
          {/* Audit CH-08 (C17c, C17j, 17T): the failure notice and «Descargar»
            follow the data card in the content, with no panel of their own. */}
          <View style={styles.actions} testID="invoice-actions">
            {failedNotice}
            {downloadButton}
          </View>
        </InvoiceColumn>
      </FormScrollView>
      {saved === null ? null : (
        <BrandToast onClose={() => setSaved(null)} testID="invoice-toast" title={saved} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { gap: spacing.sm, marginTop: 2 },
  card: { ...surfaces.card, overflow: "hidden" },
  content: { gap: spacing.md, paddingBottom: spacing.xl },
  // Audit CH-07 (C17c datos): 14 pt rows, padding 12/0, no lines (follow-up 370).
  kv: {
    flexDirection: "row",
    gap: spacing.md,
    justifyContent: "space-between",
    paddingVertical: spacing.md,
  },
  kvValue: { flexShrink: 1, textAlign: "right" },
  panelScreen: { padding: spacing.xl, paddingBottom: 0 },
  // C17c4: the photo small and whole, 150 × 200 on rosa 100 with a 200 rule.
  photo: {
    alignSelf: "center",
    backgroundColor: colors.secondaryTint,
    borderColor: colors.borderSoft,
    borderRadius: 10,
    borderWidth: 1,
    height: 200,
    width: 150,
  },
  previewCard: { ...surfaces.card, paddingVertical: spacing.md },
  screen: { gap: spacing.md },
});
