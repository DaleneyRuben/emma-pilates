import { formatMoney } from "@pilates/api-contracts";
import type { CashCloseDto } from "@pilates/api-contracts";
import {
  PrimaryButton,
  spacing,
  StateScreen,
  surfaces,
  Text,
  TextButton,
} from "@pilates/mobile-core";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { clockTime } from "../nutritionist/nutritionist-format";
import { bodyScroll, RowCard } from "../ui/card-pieces";
import { ValueRow } from "../ui/value-row";
import { asksExplanation, explanationWords } from "./cash-close-explanation";
import { CashCloseFrame } from "./cash-close-frame";
import { summaryDifference } from "./cash-close-format";

/**
 * S25 «Caja cerrada» (E-S07, E-S07a, E-S07T, E-S08b): after recording, or when
 * the day was already closed. Who closed it on a white card, «Faltan Bs 10» large
 * on the 600 main card, «Esperado · Contaste · Nota» on their own card. The one
 * action is 17B's: «Decir qué pasó» while a difference has no answer, or
 * «Corregir» once «Qué pasó» has one. One summary in S07's words for the Caja tab and Pagos (OQ-15 a).
 */
export function CashCloseSummary({
  close,
  lead,
  onExplain,
  root,
  voidedCashCentavos = 0,
}: {
  close: CashCloseDto;
  /** What leads the body, such as the Branch chips. */
  lead?: ReactNode;
  /** Opens «¿Qué pasó?», to answer or to correct (17B). */
  onExplain?: (close: CashCloseDto) => void;
  root: boolean;
  /** V13-6: the voided sales inside «Esperado», whose cash is still in the drawer. */
  voidedCashCentavos?: number;
}) {
  const explanation = close.explanation ?? null;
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
        {voidedCashCentavos > 0 ? (
          <View
            accessibilityLabel={`Ventas anuladas (efectivo en caja), ${formatMoney(voidedCashCentavos)}`}
            accessible
          >
            <ValueRow
              compact
              label="Ventas anuladas (efectivo en caja)"
              value={formatMoney(voidedCashCentavos)}
            />
          </View>
        ) : null}
        <ValueRow compact label="Contaste" value={formatMoney(close.countedCentavos)} />
        {close.note === null ? null : <ValueRow compact label="Nota" long value={close.note} />}
        {explanation === null ? null : (
          <ValueRow compact label="Qué pasó" long value={explanationWords(explanation)} />
        )}
      </RowCard>
      {onExplain === undefined ? null : explanation !== null ? (
        <TextButton
          label="Corregir"
          onPress={() => onExplain(close)}
          style={styles.correct}
          testID="cash-close-correct"
        />
      ) : asksExplanation(close) ? (
        <View style={bodyScroll.end}>
          <PrimaryButton
            label="Decir qué pasó"
            onPress={() => onExplain(close)}
            testID="cash-close-explain"
          />
        </View>
      ) : null}
    </CashCloseFrame>
  );
}

const styles = StyleSheet.create({
  // 16 under the rows: the content's 10 plus 6.
  correct: { alignSelf: "flex-end", marginTop: 6, paddingHorizontal: 0 },
  difference: {
    ...surfaces.emphasis,
    paddingHorizontal: spacing.xlSm,
    paddingVertical: spacing.lgXl,
  },
});
