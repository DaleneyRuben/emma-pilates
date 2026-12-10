import type { AttendanceReviewParams } from "../navigation/staff-route-params";
import { StubScreen } from "../navigation/stub-screen";

/** E-D41a: «¿Vino alguien?» for one class. A stub from P0C; ST-ADMIN-REVIEWS builds it. */
export function AttendanceReviewScreen({ route }: { route: { params: AttendanceReviewParams } }) {
  return (
    <StubScreen
      params={route.params}
      testID="stub-attendance-review"
      title="Asistencia por revisar"
    />
  );
}
