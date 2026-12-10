import type { EvaluationDetailParams } from "../navigation/staff-route-params";
import { StubScreen } from "../navigation/stub-screen";

/** E-H15: one evaluation of the day. A stub from P0C; ST-EVAL-ADMIN builds it. */
export function EvaluationDetailScreen({ route }: { route: { params: EvaluationDetailParams } }) {
  return <StubScreen params={route.params} testID="stub-evaluation-detail" title="Evaluación" />;
}
