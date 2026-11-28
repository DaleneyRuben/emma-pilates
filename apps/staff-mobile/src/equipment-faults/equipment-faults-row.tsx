import { useNavigation } from "@react-navigation/native";

import { PlainRow } from "../ui/plain-rows";
import { openLabel } from "./fault-copy";
import type { EquipmentFaultsParams } from "./equipment-faults-screen";
import { useOpenFaults } from "./use-open-fault-count";

/** Item 11: the faults open on the Branch that has them, not on the first one. */
export const faultsParams = (busiestBranchId: string | null | undefined): EquipmentFaultsParams =>
  busiestBranchId == null ? {} : { branchId: busiestBranchId };

/** E-H03: «Fallas de equipos · N abiertas» under «Cancelar una clase». */
export function EquipmentFaultsRow() {
  const navigation = useNavigation<{
    navigate: (screen: "EquipmentFaults", params: EquipmentFaultsParams) => void;
  }>();
  const faults = useOpenFaults();
  const count = faults?.count;
  return (
    <PlainRow
      label="Fallas de equipos"
      onPress={() => navigation.navigate("EquipmentFaults", faultsParams(faults?.busiestBranchId))}
      testID="schedule-equipment-faults"
      value={openLabel(count)}
    />
  );
}
