import { getListAdminEvaluationsQueryKey, type AdminEvaluationDto } from "@pilates/api-contracts";
import {
  boliviaCivilDate,
  EmphasisCard,
  FootScrollView,
  LoadingState,
  OutlinedButton,
  QueryFailure,
  Screen,
  spacing,
  StatePill,
  StateScreen,
  Text,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { createAdministratorApi } from "../administrator/administrator-api";
import { DataCard } from "../administrator/review-pieces";
import type { EvaluationDetailParams } from "../navigation/staff-route-params";
import { useStaffFetcher } from "../staff-fetcher";
import { BackBar } from "../ui/back-bar";
import { bodyScroll } from "../ui/card-pieces";
import {
  coverageLabel,
  evaluationFacts,
  evaluationWhen,
  isPaid,
  kindLine,
  useDayEvaluations,
} from "./admin-evaluations";
import { useMinuteClock } from "../ui/use-minute-clock";
import { ReviewColumn } from "../ui/review-column";
import { EndEvaluationSheet } from "./end-evaluation-sheet";

/**
 * E-H15/H15b (H15T/H15bT in a centred column on a tablet): one evaluation of
 * the day for the Administrator and the Coordinator. A paid one is only
 * released («Liberar horario», H15a); an included one, or one whose transfer is
 * not approved yet (V07-09), is cancelled (H15c).
 * Both go through `cancelAdminEvaluation`, then back to the day's list.
 */
export function EvaluationDetailScreen({ route }: { route: { params: EvaluationDetailParams } }) {
  const navigation = useNavigation<{ goBack: () => void }>();
  const { evaluationId } = route.params;
  const date = route.params.date ?? boliviaCivilDate(new Date());
  const { items, query } = useDayEvaluations(date, route.params.branchId ?? null);
  const evaluation = items?.find((item) => item.evaluationId === evaluationId);

  let body;
  if (query.isPending) body = <LoadingState label="Cargando la evaluación" />;
  else if (items === undefined) {
    body = (
      <QueryFailure label="No pudimos cargar la evaluación." onRetry={() => void query.refetch()} />
    );
  } else if (evaluation === undefined) {
    // Released or cancelled meanwhile: it left the day's list.
    body = <StateScreen icon="calendar" layout="inList" title="Esta evaluación ya no está" />;
  } else {
    body = <EvaluationDetail evaluation={evaluation} onEnded={() => navigation.goBack()} />;
  }
  return (
    <Screen style={styles.screen} testID="evaluation-detail">
      <BackBar column onBack={() => navigation.goBack()} title="Evaluación" />
      {body}
    </Screen>
  );
}

function EvaluationDetail({
  evaluation,
  onEnded,
}: {
  evaluation: AdminEvaluationDto;
  onEnded: () => void;
}) {
  const fetcher = useStaffFetcher();
  const queryClient = useQueryClient();
  const api = useMemo(() => createAdministratorApi(fetcher), [fetcher]);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const paid = isPaid(evaluation);
  // Once it starts it took place: the server refuses both (audit V07-02).
  const started = new Date(evaluation.startsAt) <= useMinuteClock();
  const tag = coverageLabel(evaluation);
  const facts = evaluationFacts(evaluation);

  const confirm = async () => {
    setBusy(true);
    setFailed(false);
    try {
      await api.cancelEvaluation(evaluation.evaluationId);
    } catch {
      setBusy(false);
      setFailed(true);
      return;
    }
    await queryClient.invalidateQueries({ queryKey: getListAdminEvaluationsQueryKey() });
    setBusy(false);
    setAsking(false);
    onEnded();
  };

  return (
    <>
      <FootScrollView contentContainerStyle={bodyScroll.content} style={bodyScroll.scroll}>
        <ReviewColumn>
          <View style={styles.stack}>
            <EmphasisCard
              lead={
                <View style={styles.eyebrow}>
                  <Text style={styles.when} tone="onRose" variant="etiqueta">
                    {evaluationWhen(evaluation)}
                  </Text>
                  {tag === null ? null : <StatePill tone="onRose">{tag}</StatePill>}
                </View>
              }
              note={kindLine(evaluation)}
              testID="evaluation-hero"
              title={evaluation.clientName}
            />
            {facts.length === 0 ? null : <DataCard rows={facts} testID="evaluation-facts" />}
            {started ? null : (
              <OutlinedButton
                label={paid ? "Liberar horario" : "Cancelar evaluación"}
                onPress={() => {
                  setFailed(false);
                  setAsking(true);
                }}
                testID="evaluation-end"
                tone="error"
              />
            )}
          </View>
        </ReviewColumn>
      </FootScrollView>
      <EndEvaluationSheet
        busy={busy}
        evaluation={evaluation}
        failed={failed}
        onConfirm={() => void confirm()}
        onDismiss={() => setAsking(false)}
        visible={asking}
      />
    </>
  );
}

const styles = StyleSheet.create({
  eyebrow: { alignItems: "center", flexDirection: "row", gap: spacing.sm },
  screen: { paddingHorizontal: spacing.lg },
  stack: { gap: spacing.md },
  when: { flex: 1, minWidth: 0 },
});
