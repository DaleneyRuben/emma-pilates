import {
  type ClientSaleDto,
  formatListDate,
  formatMoney,
  getListClientSalesQueryKey,
  useListClientSales,
} from "@pilates/api-contracts";
import {
  boliviaCivilDate,
  colors,
  NoticeRow,
  SectionTitle,
  spacing,
  surfaces,
  Text,
  TextButton,
} from "@pilates/mobile-core";
import { useQueryClient } from "@tanstack/react-query";
import { Fragment, useState } from "react";
import { StyleSheet, View } from "react-native";

import { useStaffFetcher } from "../staff-fetcher";
import { mistakeReportedTitle } from "../ui/mistake-row";
import { SaleMistakeSheet } from "./sale-mistake-sheet";

const methodWords: Record<ClientSaleDto["method"], string> = {
  cash: "efectivo",
  credit_only: "saldo a favor",
  transfer: "QR",
};

/** «Hoy · efectivo · Achumani · tuya», «2 nov · QR» (E-C15); «· anulada» once voided. */
export function saleLine(sale: ClientSaleDto, now: Date): string {
  const soldOn = new Date(sale.soldAt);
  const day =
    boliviaCivilDate(soldOn) === boliviaCivilDate(now)
      ? "Hoy"
      : formatListDate(soldOn).split(" ").slice(1).join(" ");
  return [
    day,
    methodWords[sale.method],
    sale.branchName,
    sale.soldByYou ? "tuya" : null,
    sale.state === "voided" ? "anulada" : null,
  ]
    .filter((part): part is string => part !== null && part !== "")
    .join(" · ");
}

/** Only her own live sale, not yet reported, can be reported (BG-11). */
const reportable = (sale: ClientSaleDto) =>
  sale.soldByYou && sale.state !== "voided" && sale.mistakeReportedAt === null;

/** How «Ventas» ends, for the rows right under it (344u): its line, a notice, or not there. */
export function useClientSalesEnd(clientId: string): "line" | "none" | "notice" {
  // Reads what the card itself loads; it never asks on its own.
  const sales = useListClientSales(clientId, {
    fetcher: useStaffFetcher(),
    query: { enabled: false },
  });
  const status: number | undefined = sales.data?.status;
  if (sales.isPending || status === 404) return "none";
  if (sales.isError || sales.data.status !== 200) return "notice";
  return sales.data.data.items.length === 0 ? "none" : "line";
}

/**
 * E-C15 / C15T «Ventas» (OQ-22 a): one row per sale, plan and amount, then
 * when, how, where and whether she sold it; «Avisar a administración» under
 * her own sale opens E-P08, and a reported sale says when. Nothing while it
 * loads or when she has no sales.
 */
export function ClientSalesCard({
  clientId,
  onReported,
}: {
  clientId: string;
  /** «Avisamos a administración», drawn by the screen over the tab bar. */
  onReported: () => void;
}) {
  const fetcher = useStaffFetcher();
  const queryClient = useQueryClient();
  const sales = useListClientSales(clientId, { fetcher });
  const [reporting, setReporting] = useState<string | null>(null);

  if (sales.isPending) return null;
  // The generated read only types its 200; an unknown Client (404) has no sales.
  const status: number | undefined = sales.data?.status;
  if (status === 404) return null;
  if (sales.isError || sales.data.status !== 200) {
    return (
      <View accessibilityRole="alert">
        <NoticeRow bordered danger message="No pudimos cargar las ventas." />
      </View>
    );
  }
  const items = sales.data.data.items;
  if (items.length === 0) return null;
  const now = new Date();

  return (
    <View>
      {/* The title brings its own 12 to the list (E-C15). */}
      <SectionTitle>Ventas</SectionTitle>
      <View style={styles.card} testID="client-sales">
        {items.map((sale, index) => (
          <Fragment key={sale.paymentId}>
            {index === 0 ? null : <View style={styles.hairline} />}
            <View style={styles.row} testID={`client-sale-${sale.paymentId}`}>
              <View style={styles.top}>
                <Text style={styles.plan} variant="titulo-fila">
                  {sale.planName}
                </Text>
                <Text variant="compacto-600">{formatMoney(sale.amountCentavos)}</Text>
              </View>
              <Text variant="secundario">{saleLine(sale, now)}</Text>
              {sale.mistakeReportedAt !== null ? (
                <Text style={styles.after} variant="compacto-600">
                  {mistakeReportedTitle(sale.mistakeReportedAt, now)}
                </Text>
              ) : reportable(sale) ? (
                <TextButton
                  label="Avisar a administración"
                  onPress={() => setReporting(sale.paymentId)}
                  style={styles.link}
                  testID={`client-sale-report-${sale.paymentId}`}
                />
              ) : null}
            </View>
          </Fragment>
        ))}
      </View>
      <SaleMistakeSheet
        onClose={() => setReporting(null)}
        onReported={() => {
          setReporting(null);
          void queryClient.invalidateQueries({ queryKey: getListClientSalesQueryKey(clientId) });
          onReported();
        }}
        paymentId={reporting}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  after: { marginTop: spacing.xs },
  card: { ...surfaces.card, overflow: "hidden" },
  hairline: { backgroundColor: colors.hairline, height: 1 },
  link: { alignSelf: "flex-start", paddingHorizontal: 0 },
  plan: { flex: 1 },
  row: { gap: spacing.xxs, paddingVertical: spacing.smLg },
  top: { flexDirection: "row", gap: spacing.sm, justifyContent: "space-between" },
});
