import type { ClassRosterParams } from "../navigation/staff-route-params";
import { StubScreen } from "../navigation/stub-screen";

/** E-H12/H13: a class, who comes and «Llegó». A stub from P0C; ST-CLASS-ROSTER builds it. */
export function ClassRosterScreen({ route }: { route: { params: ClassRosterParams } }) {
  return <StubScreen params={route.params} testID="stub-class-roster" title="Clase" />;
}
