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
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { useStaffFetcher } from "../staff-fetcher";
import { BackBar } from "../ui/back-bar";
import { bodyScroll } from "../ui/card-pieces";
import { faultOf, faultTitle, resolveNote } from "./fault-copy";

type FaultNavigation = {
  goBack: () => void;
  popTo: (
    screen: "EquipmentFaults",
    params: { branchId: string; resolved: string },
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

const FactDivider = () => <View style={styles.factDivider} testID="fault-fact-divider" />;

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

  const resolve = async () => {
    setBusy(true);
    setFailed(false);
    try {
      const response = await resolveEquipmentIssue(issue.id, undefined, fetcher);
      if (response.status !== 200) throw new Error("resolve_failed");
      await queryClient.invalidateQueries({ queryKey: getListEquipmentIssuesQueryKey() });
      setAsking(false);
      navigation.popTo(
        "EquipmentFaults",
        { branchId, resolved: `Marcamos resuelta la falla ${faultOf(issue)}.` },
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
        back="Fallas de equipos"
        onBack={() => navigation.goBack()}
        subtitle={`Falla abierta · ${branchName}`}
        title={title}
      />
      <FootScrollView contentContainerStyle={bodyScroll.content} style={bodyScroll.scroll}>
        {issue.outOfService ? (
          <View style={[styles.card, styles.warning, styles.aviso]} testID="fault-out-of-service">
            <Glyph color={colors.text} name="alert" size={20} strokeWidth={1.6} />
            <View style={styles.cardText}>
              <Text variant="titulo-fila">Fuera de servicio</Text>
              <Text variant="cuerpo">
                La instructora avisó que no se puede usar. No cuenta como disponible hasta que
                marques resuelta la falla.
              </Text>
            </View>
          </View>
        ) : null}
        <View style={[styles.card, styles.column]}>
          <Text variant="secundario">Lo que escribió</Text>
          <Text variant="cuerpo">{issue.description}</Text>
        </View>
        <View style={styles.facts}>
          <Fact label="Reportó" value={issue.reportedByName} />
          <FactDivider />
          <Fact
            label="Cuándo"
            value={`${formatListDate(issue.reportedAt)}, ${formatStartTime(issue.reportedAt)}`}
          />
          <FactDivider />
          <Fact label="Sucursal" value={branchName} />
        </View>
        {failed ? (
          // E-D38b: the ruled kit aviso, a Destructivo glyph and ink words.
          <View accessibilityRole="alert">
            <NoticeRow
              bordered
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
      <ConfirmationSheet
        busy={busy}
        confirmLabel="Sí, marcar resuelta"
        dismissLabel="No, volver"
        note="La falla queda en Resueltas, con tu nombre."
        onConfirm={() => void resolve()}
        onDismiss={() => setAsking(false)}
        testID="fault-resolve-sheet"
        title={`¿Marcar resuelta la falla ${faultOf(issue)}?`}
        tone="primary"
        visible={asking}
      >
        <Text variant="cuerpo">{resolveNote(issue)}</Text>
      </ConfirmationSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Audit SF-10 (E-H07 aviso): a white card ringed in rosa 400, not the 50 surface.
  aviso: { backgroundColor: colors.card, borderColor: colors.borderStrong, borderWidth: 1 },
  card: { ...surfaces.card, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  cardText: { flex: 1, gap: spacing.xxs },
  column: { gap: spacing.sm },
  fact: {
    alignItems: "baseline",
    flexDirection: "row",
    gap: spacing.md,
    justifyContent: "space-between",
    paddingHorizontal: spacing.mdLg,
    paddingVertical: spacing.md,
  },
  factDivider: { backgroundColor: colors.hairline, height: 1, marginHorizontal: spacing.mdLg },
  factValue: { flex: 1, textAlign: "right" },
  facts: { ...surfaces.card, overflow: "hidden" },
  screen: { paddingHorizontal: spacing.lg },
  warning: {
    alignItems: "flex-start",
    backgroundColor: colors.errorSurface,
    flexDirection: "row",
    gap: spacing.smLg,
  },
});
