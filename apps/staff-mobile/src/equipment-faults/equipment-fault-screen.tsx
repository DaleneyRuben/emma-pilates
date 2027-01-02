import {
  formatListDate,
  getListEquipmentIssuesQueryKey,
  resolveEquipmentIssue,
  type EquipmentIssueDto,
} from "@pilates/api-contracts";
import {
  colors,
  ConfirmationSheet,
  FootScrollView,
  formatStartTime,
  Glyph,
  NoticeRow,
  PrimaryButton,
  Screen,
  spacing,
  surfaces,
  Text,
  useInDetailPanel,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { useStaffFetcher } from "../staff-fetcher";
import { BackBar } from "../ui/back-bar";
import { ReviewColumn } from "../ui/review-column";
import { bodyScroll } from "../ui/card-pieces";
import { faultOf, faultTitle, resolveNote } from "./fault-copy";
import { useFaultPage } from "./use-open-fault-count";

type FaultNavigation = {
  goBack: () => void;
  popTo: (
    screen: "EquipmentFaults",
    params: { branchId: string; resolved?: string },
    options: { merge: boolean },
  ) => void;
};

/** Audit SD-06 (E-D38 datos): one fact per 12/14 row, compacto over compacto-600. */
function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.fact} testID="fault-fact">
      <Text variant="compacto">{label}</Text>
      <Text style={styles.factValue} variant="compacto-600">
        {value}
      </Text>
    </View>
  );
}

/**
 * E-H07, E-H08 (owner, 2026-11-28): one open fault from the list (there is no
 * read of a single one) and «Marcar resuelta» behind its confirmation.
 */
export function EquipmentFaultScreen({
  route,
}: {
  route: { params: { issue: EquipmentIssueDto; branchId: string; branchName: string } };
}) {
  const { issue, branchId, branchName } = route.params;
  const navigation = useNavigation<FaultNavigation>();
  const fetcher = useStaffFetcher();
  const queryClient = useQueryClient();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const title = faultTitle(issue);
  const open = useFaultPage(branchId, "open");
  // Redesign E-H06T: beside the list, whose field already names the Branch.
  const inPanel = useInDetailPanel();

  const resolve = async () => {
    setBusy(true);
    setFailed(false);
    try {
      const response = await resolveEquipmentIssue(issue.id, undefined, fetcher);
      const code = (response.data as { code?: unknown } | null)?.code;
      // Somebody else resolved it first: it is no longer open, so back to the list without it.
      const already = code === "equipment_issue_resolved";
      if (response.status !== 200 && !already) throw new Error("resolve_failed");
      await queryClient.invalidateQueries({ queryKey: getListEquipmentIssuesQueryKey() });
      setAsking(false);
      navigation.popTo(
        "EquipmentFaults",
        {
          branchId,
          resolved: already
            ? "Esta falla ya estaba resuelta."
            : `Marcamos resuelta la falla ${faultOf(issue)}.`,
        },
        { merge: true },
      );
    } catch {
      setAsking(false);
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen style={styles.screen}>
      <BackBar
        column
        back="Fallas de equipos"
        onBack={() => navigation.goBack()}
        subtitle={inPanel ? "Falla abierta" : `Falla abierta · ${branchName}`}
        title={title}
      />
      <ReviewColumn>
        <FootScrollView contentContainerStyle={bodyScroll.content} style={bodyScroll.scroll}>
          {issue.outOfService ? (
            <View style={[styles.card, styles.warning]} testID="fault-out-of-service">
              <Glyph color={colors.text} name="alert" size={20} strokeWidth={1.6} />
              {/* Redesign E-H07: the aviso is its title alone. */}
              <View style={styles.cardText}>
                <Text variant="titulo-fila">Fuera de servicio</Text>
              </View>
            </View>
          ) : null}
          <View style={[styles.card, styles.column]} testID="fault-description">
            <Text variant="secundario">Lo que escribió</Text>
            <Text variant="cuerpo">{issue.description}</Text>
          </View>
          <View style={styles.facts}>
            <Fact label="Reportó" value={issue.reportedByName} />
            <Fact
              label="Cuándo"
              value={`${formatListDate(issue.reportedAt)}, ${formatStartTime(issue.reportedAt)}`}
            />
            {/* Redesign E-H07, E-D38: the Branch is in the subtitle, not a fact. */}
          </View>
          {failed ? (
            // E-D38b: the one error notice, all in Destructivo (R07).
            <View accessibilityRole="alert">
              <NoticeRow
                bordered
                danger
                message="No pudimos marcar resuelta la falla. Inténtalo de nuevo."
                testID="fault-resolve-failure"
              />
            </View>
          ) : null}
          {/* Redesign (rule 27): the actions end the content, no footer panel. */}
          <View style={bodyScroll.end} testID="fault-actions">
            <PrimaryButton
              label="Marcar resuelta"
              onPress={() => setAsking(true)}
              testID="fault-resolve"
            />
          </View>
        </FootScrollView>
      </ReviewColumn>
      <ConfirmationSheet
        busy={busy}
        confirmLabel="Sí, marcar resuelta"
        onConfirm={() => void resolve()}
        onDismiss={() => setAsking(false)}
        testID="fault-resolve-sheet"
        title={`¿Marcar resuelta la falla ${faultOf(issue)}?`}
        tone="primary"
        visible={asking}
      >
        <Text variant="cuerpo">{resolveNote(issue, open.data)}</Text>
      </ConfirmationSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { ...surfaces.card, paddingVertical: spacing.md },
  cardText: { flex: 1, gap: spacing.xxs },
  column: { gap: spacing.sm },
  fact: {
    alignItems: "baseline",
    flexDirection: "row",
    gap: spacing.md,
    justifyContent: "space-between",
    paddingVertical: spacing.md,
  },
  factValue: { flex: 1, textAlign: "right" },
  facts: { ...surfaces.card, overflow: "hidden" },
  screen: { paddingHorizontal: spacing.lg },
  // Audit SF-10 (E-H07 aviso): its two lines in rosa 400.
  warning: {
    alignItems: "flex-start",
    borderBottomColor: colors.borderStrong,
    borderTopColor: colors.borderStrong,
    flexDirection: "row",
    gap: spacing.smLg,
  },
});
