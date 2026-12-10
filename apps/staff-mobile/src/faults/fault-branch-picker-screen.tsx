import { StubScreen } from "../navigation/stub-screen";

/** E-I17: «¿En qué sucursal?» before reporting a fault from Perfil. A stub from P0C; ST-FAULTS builds it. */
export function FaultBranchPickerScreen() {
  return <StubScreen testID="stub-fault-branch-picker" title="Reportar una falla" />;
}
