import type { DaysOffRequestParams } from "../navigation/staff-route-params";
import { StubScreen } from "../navigation/stub-screen";

/** E-D44: a Nutritionist's request for days off. A stub from P0C; ST-ADMIN-REVIEWS builds it. */
export function DaysOffRequestScreen({ route }: { route: { params: DaysOffRequestParams } }) {
  return <StubScreen params={route.params} testID="stub-days-off-request" title="Días libres" />;
}
