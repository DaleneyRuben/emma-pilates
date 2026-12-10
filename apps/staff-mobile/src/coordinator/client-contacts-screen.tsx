import type { ClientContactsParams } from "../navigation/staff-route-params";
import { StubScreen } from "../navigation/stub-screen";

/** E-C16: a Client's contact history. A stub from P0C; ST-CONTACTS builds it. */
export function ClientContactsScreen({ route }: { route: { params: ClientContactsParams } }) {
  return <StubScreen params={route.params} testID="stub-client-contacts" title="Contactos" />;
}
