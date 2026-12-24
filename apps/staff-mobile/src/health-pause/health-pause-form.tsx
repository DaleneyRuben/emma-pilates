import {
  type ClientHealthPausesDto,
  formatListDate,
  type HealthPauseDto,
  previewHealthPause,
  previewHealthPauseChange,
} from "@pilates/api-contracts";
import {
  boliviaCivilDate,
  bookingClosedUntil,
  FormField,
  PrimaryButton,
  spacing,
  Text,
  useStudioRules,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

import { ChangeRow } from "../administrator/salaries/pay-salary-rows";
import type { HealthPauseDraft, PausedClient } from "../navigation/staff-route-params";
import { useStaffFetcher } from "../staff-fetcher";
import { RowCard } from "../ui/card-pieces";
import { ClippedFormScrollView } from "../ui/foot-column";
import { canBookFromLine, pauseRefusal } from "./health-pause-copy";
import { FirstDaySheet, LastDaySheet } from "./pause-day-sheet";
import { pauseActions, PauseError } from "./pause-parts";
import { type PauseNavigation, useMounted } from "./use-health-pause";

const noteMaxLength = 500;
export const noteReaders = "Solo la ven administración y coordinación.";

/**
 * E-C18 and E-C22: both days of the pause and its note. «Continuar» asks the
 * API what they would do; a refusal is said here, over the button, and an
 * answer opens the review with it.
 */
export function HealthPauseForm({
  client,
  draft,
  list,
  pause,
}: {
  client: PausedClient;
  draft?: HealthPauseDraft;
  list: ClientHealthPausesDto;
  /** The pause being changed; left out for a new one. */
  pause?: HealthPauseDto;
}) {
  const navigation = useNavigation<PauseNavigation>();
  const fetcher = useStaffFetcher();
  const today = boliviaCivilDate(new Date());
  const closedUntil = bookingClosedUntil(useStudioRules(fetcher));
  const mounted = useMounted();
  // What she wrote over an older version is let go: someone else changed it since.
  const kept = draft?.version === pause?.version ? draft : undefined;
  const [startsOn, setStartsOn] = useState(kept?.startsOn ?? pause?.startsOn ?? null);
  const [endsOn, setEndsOn] = useState(kept?.endsOn ?? pause?.endsOn ?? null);
  const [note, setNote] = useState(kept?.note ?? pause?.note ?? "");
  const [picking, setPicking] = useState<"first" | "last" | null>(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fixedFirstDay = pause !== undefined && !pause.canChangeFirstDay;

  const actions = useRef<View>(null);

  const next = async () => {
    if (startsOn === null || endsOn === null) return;
    setChecking(true);
    setError(null);
    const dates = { endsOn, startsOn };
    try {
      const response =
        pause === undefined
          ? await previewHealthPause(client.clientId, dates, undefined, fetcher)
          : await previewHealthPauseChange(pause.id, dates, undefined, fetcher);
      if (!mounted.current) return;
      if (response.status === 200) {
        navigation.navigate("HealthPauseReview", {
          ...client,
          draft: { ...dates, note, version: pause?.version },
          pause: pause && { id: pause.id, version: pause.version },
          preview: response.data,
        });
      } else {
        setError(
          pauseRefusal(response.data, pause !== undefined)?.text ?? "No pudimos cargar sus clases.",
        );
      }
    } catch {
      setError("No pudimos cargar sus clases.");
    } finally {
      setChecking(false);
    }
  };

  return (
    <ClippedFormScrollView foot="column" revealAboveKeyboard={actions} testID="health-pause-form">
      <RowCard>
        <ChangeRow
          detail={fixedFirstDay ? "Lo cambia la administradora" : undefined}
          label="Primer día en pausa"
          onPress={fixedFirstDay ? undefined : () => setPicking("first")}
          value={startsOn === null ? undefined : formatListDate(startsOn)}
        />
        <ChangeRow
          detail={endsOn === null ? undefined : canBookFromLine(endsOn, closedUntil)}
          label="Último día en pausa"
          onPress={() => setPicking("last")}
          value={endsOn === null ? undefined : formatListDate(endsOn)}
        />
      </RowCard>
      <View style={styles.note}>
        <FormField
          label="Nota"
          maxLength={noteMaxLength}
          multiline
          onChangeText={setNote}
          optional
          style={styles.field}
          testID="health-pause-note"
          value={note}
        />
        <View style={styles.under}>
          <Text style={styles.readers} variant="secundario">
            {noteReaders}
          </Text>
          <Text variant="secundario">{`${note.length}/${noteMaxLength}`}</Text>
        </View>
      </View>
      <PauseError>{error}</PauseError>
      <View ref={actions} style={pauseActions.block} testID="health-pause-actions">
        <PrimaryButton
          busy={checking}
          disabled={startsOn === null || endsOn === null}
          disabledReason="Elige las fechas"
          label="Continuar"
          onPress={() => void next()}
        />
      </View>
      {picking === "first" ? (
        <FirstDaySheet
          earliestStartsOn={list.earliestStartsOn}
          lastAttendedOn={list.lastAttendedOn}
          onClose={() => setPicking(null)}
          onUse={(day) => {
            setStartsOn(day);
            if (endsOn !== null && endsOn < day) setEndsOn(null);
            setError(null);
            setPicking(null);
          }}
          picked={startsOn}
          today={today}
        />
      ) : null}
      {picking === "last" ? (
        <LastDaySheet
          closedUntil={closedUntil}
          onClose={() => setPicking(null)}
          onUse={(day) => {
            setEndsOn(day);
            setError(null);
            setPicking(null);
          }}
          picked={endsOn}
          startsOn={startsOn}
          today={today}
        />
      ) : null}
    </ClippedFormScrollView>
  );
}

const styles = StyleSheet.create({
  field: { minHeight: 88, paddingVertical: spacing.md, textAlignVertical: "top" },
  note: { gap: spacing.smd },
  readers: { flex: 1 },
  under: { flexDirection: "row", gap: spacing.md, justifyContent: "space-between" },
});
