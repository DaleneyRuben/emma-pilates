import {
  getListNutritionistAgendaQueryKey,
  getListOwnDaysOffQueryKey,
} from "@pilates/api-contracts";
import {
  colors,
  fieldTextProps,
  NoticeRow,
  PrimaryButton,
  radii,
  Screen,
  spacing,
  surfaces,
  Text,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { StyleSheet, TextInput, View } from "react-native";

import { useStaffFetcher } from "../staff-fetcher";
import { BackBar } from "../ui/back-bar";
import { bodyScroll, CardLabel } from "../ui/card-pieces";
import { ClippedFormScrollView } from "../ui/foot-column";
import { CivilDateSheet } from "./civil-date-sheet";
import { requestProblem, type SentRequest } from "./days-off-copy";
import { useBookedEvaluationsIn } from "./days-off-preview";
import { createNutritionistApi } from "./nutritionist-api";
import { addCivilDays, boliviaToday } from "./nutritionist-format";
import { BookedPreview, DayBox } from "./request-days-off-parts";

type RequestNavigation = {
  goBack: () => void;
  popTo: (
    screen: "Availability",
    params: { daysOff: SentRequest },
    options: { merge: boolean },
  ) => void;
};

/** The API's longest request: 92 days counted from the first (day-off-rules). */
const longestDays = 92;
const reasonLength = 200;

/**
 * «Pedir días libres» (E-N11, N11a; tablet N11T, N11aT beside the list): the
 * days, the reason only administration reads, and what happens to the
 * Evaluations booked on them. Days with none are hers at once; otherwise
 * administration decides. No way to withdraw a pending request (OQ-12 a).
 */
export function RequestDaysOffScreen({
  embedded = false,
  onDone,
}: {
  embedded?: boolean;
  /** Beside the list: what sending does instead of going back. */
  onDone?: (request: SentRequest) => void;
}) {
  const navigation = useNavigation<RequestNavigation>();
  const fetcher = useStaffFetcher();
  const queryClient = useQueryClient();
  const today = boliviaToday();
  const [startsOn, setStartsOn] = useState<string | null>(null);
  const [endsOn, setEndsOn] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [picking, setPicking] = useState<"from" | "until" | null>(null);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  // Retest OBS21: while she writes the reason, the button scrolls above the keyboard.
  const [writing, setWriting] = useState(false);
  // The keyboard's avoidance measures from the form's top, under the title,
  // in the window: beside the list (N11T) the panel does not start at its top.
  const band = useRef<View>(null);
  const [bandBottom, setBandBottom] = useState(0);
  const preview = useBookedEvaluationsIn(startsOn, endsOn);
  const booked = preview.data ?? null;
  const trimmed = reason.trim();
  const toAdministration = booked !== null && booked.length > 0;

  const pickFrom = (day: string) => {
    // Tester BUG3: an error about the old days goes with them.
    setMessage(null);
    setStartsOn(day);
    // The last day follows the first when it would end before it or too far after.
    if (endsOn === null || endsOn < day || endsOn > addCivilDays(day, longestDays - 1)) {
      setEndsOn(day);
    }
    setPicking(null);
  };

  const send = async () => {
    if (startsOn === null || endsOn === null || trimmed === "") return;
    setSending(true);
    setMessage(null);
    try {
      const { dayOffId, state } = await createNutritionistApi(fetcher).requestDaysOff({
        startsOn,
        endsOn,
        reason: trimmed,
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: getListOwnDaysOffQueryKey() }),
        queryClient.invalidateQueries({ queryKey: getListNutritionistAgendaQueryKey() }),
      ]);
      if (embedded) onDone?.({ dayOffId, state });
      else navigation.popTo("Availability", { daysOff: { dayOffId, state } }, { merge: true });
    } catch (error) {
      setMessage(requestProblem(error));
    } finally {
      setSending(false);
    }
  };

  const disabledReason =
    startsOn === null ? "Elige los días" : trimmed === "" ? "Escribe el motivo" : undefined;
  const reasonText = fieldTextProps(reason);
  const Frame = embedded ? View : Screen;
  return (
    <Frame style={embedded ? styles.panel : styles.screen}>
      <View
        onLayout={() =>
          band.current?.measureInWindow((_x, y, _width, height) => setBandBottom(y + height))
        }
        ref={band}
      >
        {embedded ? (
          // N11T: beside the list the title stands alone in `titulo-pagina`, with no way back.
          <Text accessibilityRole="header" style={styles.panelTitle} variant="titulo-pagina">
            Pedir días libres
          </Text>
        ) : (
          <BackBar
            back="Mi disponibilidad"
            onBack={() => navigation.goBack()}
            title="Pedir días libres"
          />
        )}
      </View>
      <ClippedFormScrollView
        keyboardDismissMode="on-drag"
        keyboardVerticalOffset={bandBottom}
        revealEndWithKeyboard={writing}
        testID="days-off-form"
      >
        <View style={styles.card} testID="days-off-days">
          <CardLabel>Días</CardLabel>
          <View style={styles.days}>
            <DayBox label="Desde" onPress={() => setPicking("from")} value={startsOn} />
            <DayBox label="Hasta" onPress={() => setPicking("until")} value={endsOn} />
          </View>
        </View>
        <View style={styles.card}>
          <CardLabel>Motivo</CardLabel>
          <TextInput
            accessibilityLabel="Motivo"
            maxFontSizeMultiplier={reasonText.maxFontSizeMultiplier}
            maxLength={reasonLength}
            onBlur={() => setWriting(false)}
            onChangeText={setReason}
            onFocus={() => setWriting(true)}
            placeholderTextColor={reasonText.placeholderTextColor}
            style={[styles.reason, reasonText.style]}
            testID="days-off-reason"
            value={reason}
          />
          <Text variant="secundario">Lo ve administración. Las clientas no lo ven.</Text>
        </View>
        {booked === null ? null : <BookedPreview booked={booked} />}
        {message === null ? null : <NoticeRow bordered danger message={message} />}
        <View style={bodyScroll.end}>
          <PrimaryButton
            busy={sending}
            disabled={disabledReason !== undefined}
            disabledReason={disabledReason}
            label={toAdministration ? "Enviar pedido a administración" : "Pedir días libres"}
            onPress={() => void send()}
            testID="days-off-send"
          />
        </View>
      </ClippedFormScrollView>
      <CivilDateSheet
        first={today}
        last={addCivilDays(today, 365)}
        onClose={() => setPicking(null)}
        onPick={pickFrom}
        title="Desde"
        today={today}
        value={startsOn}
        visible={picking === "from"}
      />
      <CivilDateSheet
        first={startsOn ?? today}
        last={addCivilDays(startsOn ?? today, longestDays - 1)}
        onClose={() => setPicking(null)}
        onPick={(day) => {
          setMessage(null);
          setEndsOn(day);
          if (startsOn === null) setStartsOn(day);
          setPicking(null);
        }}
        title="Hasta"
        today={today}
        value={endsOn}
        visible={picking === "until"}
      />
    </Frame>
  );
}

const styles = StyleSheet.create({
  // E-N11: a caption and its fields, with no lines (344u).
  card: { ...surfaces.controls, gap: spacing.smLg },
  days: { flexDirection: "row", gap: spacing.smLg },
  panel: { flex: 1, paddingHorizontal: spacing.lg },
  panelTitle: { paddingBottom: spacing.sm, paddingTop: spacing.md },
  // Board N11: the reason's box, white with the 1.5 pt 400 outline, 52 tall.
  reason: {
    backgroundColor: colors.card,
    borderColor: colors.borderStrong,
    borderRadius: radii.inset,
    borderWidth: 1.5,
    minHeight: 52,
    paddingHorizontal: spacing.mdLg,
    paddingVertical: spacing.md,
  },
  screen: { paddingHorizontal: spacing.lg },
});
