import { StubScreen } from "../navigation/stub-screen";

/** E-N11/N11a: block days, or ask administration when evaluations are booked. A stub from P0C; ST-NUTRI-AVAIL builds it. */
export function RequestDaysOffScreen() {
  return <StubScreen testID="stub-request-days-off" title="Bloquear días" />;
}
