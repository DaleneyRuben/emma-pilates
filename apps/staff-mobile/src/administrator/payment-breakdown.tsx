import { formatMoney } from "@pilates/api-contracts";
import {
  Chevron,
  discountPercent,
  joinedCard,
  spacing,
  surfaces,
  Text,
} from "@pilates/mobile-core";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { ValueRow } from "../ui/value-row";

// Walkthrough n.º 73: a discounted Plan shows what she saw paying, in C09's
// «Desglose» words, on the rows S10's «A cobrar» uses. A full price needs none.
// Decision 5.5 (E-D04, E-D06): folded under «Ver desglose» until she opens it.
// `joined` is right under the receipt's block: one line between the two (344u).
export function PaymentBreakdown({
  joined = false,
  payment,
}: {
  joined?: boolean;
  payment: { planPriceCentavos: number; discountCentavos?: number; amountDueCentavos: number };
}) {
  const [open, setOpen] = useState(false);
  const discount = payment.discountCentavos ?? 0;
  if (discount <= 0) return null;
  const percent = discountPercent({
    listPriceCentavos: payment.planPriceCentavos,
    priceCentavos: payment.planPriceCentavos - discount,
  });
  return (
    <View style={[styles.card, joined && joinedCard()]} testID="payment-breakdown">
      <Pressable
        accessibilityLabel="Ver desglose"
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((current) => !current)}
        style={styles.toggle}
      >
        <Text style={styles.label} variant="compacto-600">
          Ver desglose
        </Text>
        <Chevron direction={open ? "up" : "down"} flush size={16} />
      </Pressable>
      {open ? (
        <View>
          <ValueRow
            compact
            label="Precio del plan"
            value={formatMoney(payment.planPriceCentavos)}
          />
          <ValueRow
            compact
            label={percent === null ? "Descuento" : `Descuento ${percent} %`}
            value={`−${formatMoney(discount)}`}
          />
          <ValueRow compact label="Total" strong value={formatMoney(payment.amountDueCentavos)} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { ...surfaces.card, overflow: "hidden" },
  label: { flex: 1 },
  toggle: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 48,
  },
});
