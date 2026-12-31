import type { DayOffDto } from "@pilates/api-contracts";
import { FormField, surfaces } from "@pilates/mobile-core";
import { useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { RejectButton } from "./reject-button";

import { ActionBlock, RowCard } from "../ui/card-pieces";
import { ClippedFormScrollView } from "../ui/foot-column";
import { PersonRow } from "../ui/person-row";
import { daysOffCount, daysOffRange } from "./days-off-format";
import { FailureNotice, firstNameOf, reasonMaxLength } from "./review-pieces";

/**
 * E-D44a/D44aT «Rechazar el pedido»: who and which days, her reason, then the
 * one outline Destructivo action (decision 10), live once a reason is written.
 * The way back is the header's «‹ Días libres».
 */
export function DaysOffRejectStep({
  busy,
  dayOff,
  failure,
  onReject,
}: {
  busy: boolean;
  dayOff: DayOffDto;
  failure: string | null;
  onReject: (reason: string) => void;
}) {
  const [reason, setReason] = useState("");
  const actions = useRef<View>(null);
  const trimmed = reason.trim();
  return (
    <ClippedFormScrollView revealAboveKeyboard={actions} testID="days-off-reject">
      <RowCard>
        <PersonRow
          amount={daysOffCount(dayOff)}
          detail={daysOffRange(dayOff)}
          name={dayOff.nutritionistName}
          testID="days-off-reject-row"
        />
      </RowCard>
      <View style={styles.card} testID="days-off-reject-reason">
        <FormField
          label={`Motivo para ${firstNameOf(dayOff.nutritionistName)}`}
          maxLength={reasonMaxLength}
          multiline
          onChangeText={setReason}
          style={styles.message}
          value={reason}
        />
      </View>
      <ActionBlock ref={actions} testID="days-off-reject-actions">
        <FailureNotice message={failure} />
        <RejectButton
          busy={busy}
          label="Rechazar el pedido"
          onPress={() => onReject(trimmed)}
          ready={trimmed !== ""}
        />
      </ActionBlock>
    </ClippedFormScrollView>
  );
}

const styles = StyleSheet.create({
  // E-D11, E-D44a.
  message: { minHeight: 112, textAlignVertical: "top" },
  card: surfaces.controls,
});
