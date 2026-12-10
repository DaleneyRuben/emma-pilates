import type { SaleMistakeParams } from "../navigation/staff-route-params";
import { StubScreen } from "../navigation/stub-screen";

/** E-D43: a sale reported as wrong. A stub from P0C; ST-ADMIN-REVIEWS builds it. */
export function SaleMistakeScreen({ route }: { route: { params: SaleMistakeParams } }) {
  return <StubScreen params={route.params} testID="stub-sale-mistake" title="Venta con error" />;
}
