import type { AdminEvaluationDto } from "@pilates/api-contracts";
import {
  Chevron,
  illustrations,
  LoadingState,
  QueryFailure,
  SectionTitle,
  spacing,
  StateScreen,
  Text,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { Pressable, StyleSheet, View } from "react-native";

import { RowTag } from "../administrator/review-pieces";
import type { EvaluationDetailParams } from "../navigation/staff-route-params";
import { PlainRowGroup } from "../ui/plain-rows";
import {
  clock,
  coverageLabel,
  evaluationCount,
  kindLine,
  useDayEvaluations,
} from "./admin-evaluations";

type EvaluationsNavigation = {
  navigate: (screen: "EvaluationDetail", params: EvaluationDetailParams) => void;
};

/**
 * E-H14/H14T: Horario's «Evaluaciones» side, the chosen day's evaluations at
 * the Branch, each opening its detail (E-H15). Mounted by Horario inside its
 * own scroll, under the selector.
 */
export function EvaluationsDayList({ date, branchId }: { date: string; branchId: string | null }) {
  const navigation = useNavigation<EvaluationsNavigation>();
  const { items, query } = useDayEvaluations(date, branchId);

  let body;
  if (query.isPending) body = <LoadingState label="Cargando evaluaciones" />;
  else if (items === undefined) {
    body = (
      <QueryFailure
        label="No pudimos cargar las evaluaciones."
        onRetry={() => void query.refetch()}
      />
    );
  } else if (items.length === 0) {
    body = (
      <StateScreen
        figureSize={104}
        icon="calendar"
        illustration={illustrations.side}
        layout="inList"
        title="Este día no hay evaluaciones"
      />
    );
  } else {
    body = (
      <View style={styles.list}>
        <SectionTitle>{evaluationCount(date, items.length)}</SectionTitle>
        <PlainRowGroup testID="evaluations-day-rows">
          {items.map((evaluation) => (
            <EvaluationRow
              evaluation={evaluation}
              key={evaluation.evaluationId}
              onPress={() =>
                navigation.navigate("EvaluationDetail", {
                  evaluationId: evaluation.evaluationId,
                  date,
                  branchId,
                })
              }
            />
          ))}
        </PlainRowGroup>
      </View>
    );
  }
  return <View testID="evaluations-day-list">{body}</View>;
}

/** H14's row: «10:30 · Isabel Arce», the kind and nutritionist, the tag, a chevron. */
function EvaluationRow({
  evaluation,
  onPress,
}: {
  evaluation: AdminEvaluationDto;
  onPress: () => void;
}) {
  const title = `${clock(evaluation)} · ${evaluation.clientName}`;
  const detail = kindLine(evaluation);
  const tag = coverageLabel(evaluation);
  return (
    <Pressable
      accessibilityLabel={[title, detail, tag].filter(Boolean).join(", ")}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      testID={`evaluation-row-${evaluation.evaluationId}`}
    >
      <View style={styles.body}>
        <Text variant="titulo-fila">{title}</Text>
        <Text ellipsizeMode="tail" numberOfLines={1} variant="secundario">
          {detail}
        </Text>
      </View>
      {tag === null ? null : <RowTag label={tag} />}
      <Chevron direction="right" size={16} strokeWidth={1.5} tone="quiet" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, gap: 1, minWidth: 0 },
  list: { gap: spacing.md },
  pressed: { opacity: 0.7 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    minHeight: 64,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
});
