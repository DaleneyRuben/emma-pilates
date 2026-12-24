import { formatMoney } from "@pilates/api-contracts";
import type { CashCloseDto } from "@pilates/api-contracts";
import { spacing, StateScreen, surfaces, Text } from "@pilates/mobile-core";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { clockTime } from "../nutritionist/nutritionist-format";
import { RowCard } from "../ui/card-pieces";
import { ValueRow } from "../ui/value-row";
import { CashCloseFrame } from "./cash-close-frame";
import { summaryDifference } from "./cash-close-format";

/**
 * S25 «Caja cerrada» (E-S07, E-S07a, E-S07T, E-S08b): after recording, or when
 * the day was already closed. Who closed it on a white card, «Faltan Bs 10» large
 * on the 600 main card, «Esperado · Contaste · Nota» on their own card, and no
 * button. One summary in S07's words for the Caja tab and Pagos (OQ-15 a).
 */
export function CashCloseSummary({
  close,
  lead,
  root,
}: {
  close: CashCloseDto;
  /** What leads the body, such as the Branch chips. */
  lead?: ReactNode;
  root: boolean;
}) {
  const difference = summaryDifference(close.differenceCentavos);
  return (
    <CashCloseFrame root={root}>
      {lead}
      <View accessibilityLabel="Caja cerrada">
        <StateScreen
          discSize={56}
          icon="check"
          layout="result"
          testID="cash-close-result"
          note={`La cerró ${close.closedByName} a las ${clockTime(close.closedAt)}.`}
          title="Caja cerrada"
        />
      </View>
      <View accessibilityLabel={difference} accessible style={styles.difference}>
        <Text tone="onRose" variant="cifra-grande">
          {difference}
        </Text>
      </View>
      <RowCard>
        <ValueRow compact label="Esperado" value={formatMoney(close.expectedCentavos)} />
        <ValueRow compact label="Contaste" value={formatMoney(close.countedCentavos)} />
        {close.note === null ? null : <ValueRow compact label="Nota" value={close.note} />}
      </RowCard>
    </CashCloseFrame>
  );
}

const styles = StyleSheet.create({
  difference: {
    ...surfaces.emphasis,
    paddingHorizontal: spacing.xlSm,
    paddingVertical: spacing.lgXl,
  },
});
