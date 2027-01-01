import { formatMoney, type PlanQuoteDto } from "@pilates/api-contracts";
import {
  ClientFace,
  colors,
  initials,
  radii,
  spacing,
  StatePill,
  surfaces,
  Text,
} from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { useStaffFetcher } from "../staff-fetcher";
import { staffPlanPrice } from "./staff-plan-terms";

/** What a founder price takes off the list price, or 0. */
export const quoteDiscount = (quote: PlanQuoteDto): number =>
  quote.listPriceCentavos !== undefined && quote.listPriceCentavos > quote.priceCentavos
    ? quote.listPriceCentavos - quote.priceCentavos
    : 0;

/**
 * Staff pick E3 C (E-P02): what is collected, on top, as the 600 hero. Her
 * initials in a white circle (or her photo), the Plan, «A cobrar» large, and
 * the list price and the discount on the right. Credit is retired (PAY-005):
 * the amount is the full price. A QR sale waits for administration, so the
 * block starts with a «Por confirmar» tag (D4, E-P05).
 */
export function PaymentChargeBlock({
  clientName,
  clientPhoto,
  pending = false,
  quote,
}: {
  clientName: string;
  clientPhoto: { imageAssetId: string } | null;
  /** The sale goes by QR: tagged «Por confirmar». */
  pending?: boolean;
  quote: PlanQuoteDto;
}) {
  const fetcher = useStaffFetcher();
  const discount = quoteDiscount(quote);
  // Past the last day that keeps her discount: the amount alone (idea 9).
  const amountOnly = quote.discountStartsBy !== undefined && quote.listPriceCentavos === undefined;
  return (
    <View style={styles.block} testID="payment-charge-block">
      {/* STA-033: on a line of its own, over her name. */}
      {pending ? (
        <StatePill style={styles.tag} testID="payment-pending-tag" tone="onRose">
          Por confirmar
        </StatePill>
      ) : null}
      <View style={styles.who}>
        {clientPhoto === null ? (
          <View style={styles.circle}>
            <Text allowFontScaling={false} tone="onRose" variant="boton-chico">
              {initials(clientName)}
            </Text>
          </View>
        ) : (
          <ClientFace fetcher={fetcher} name={clientName} photo={clientPhoto} size={32} />
        )}
        <Text style={styles.name} tone="onRose" variant="compacto-600">
          {`${clientName} · ${quote.name}`}
        </Text>
      </View>
      <View style={styles.bottom}>
        <View style={styles.charge}>
          <Text tone="onRose" variant="etiqueta">
            A cobrar
          </Text>
          <Text tone="onRose" variant="cifra-grande">
            {formatMoney(quote.priceCentavos)}
          </Text>
        </View>
        <View style={styles.detail}>
          {amountOnly ? null : (
            <Text tone="onRose" variant="compacto">
              {staffPlanPrice(quote)}
            </Text>
          )}
          {discount > 0 ? (
            <Text tone="onRose" variant="compacto">
              {`Descuento · −${formatMoney(discount)}`}
            </Text>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    ...surfaces.emphasis,
    gap: spacing.lg,
    paddingHorizontal: spacing.lgXl,
    paddingVertical: spacing.lg,
  },
  bottom: {
    alignItems: "flex-end",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
    justifyContent: "space-between",
  },
  charge: { gap: spacing.xs },
  // 1.7.0: cacao initials on a #EFE1DD disc, as on every rose card.
  circle: {
    alignItems: "center",
    backgroundColor: colors.secondaryTint,
    borderRadius: radii.pill,
    height: 32,
    justifyContent: "center",
    width: 32,
  },
  // STA-041: one left edge for both lines, beside the amount or under it.
  detail: { flexShrink: 1, gap: spacing.xs, paddingBottom: spacing.xxs },
  name: { flex: 1 },
  tag: { alignSelf: "flex-start", marginBottom: -spacing.sm },
  who: { alignItems: "center", flexDirection: "row", gap: spacing.md },
});
