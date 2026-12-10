import { Text } from "@pilates/mobile-core";

/**
 * E-H14: Horario's «Evaluaciones» side, the day's evaluations. A stub from
 * P0C; ST-EVAL-ADMIN builds it and ST-CLASS-ROSTER mounts it.
 */
export function EvaluationsDayList({ date }: { date: string; branchId: string | null }) {
  return (
    <Text testID="stub-evaluations-day-list" variant="compacto">
      Evaluaciones del {date} en preparación.
    </Text>
  );
}
