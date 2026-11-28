import { useNavigation } from "@react-navigation/native";

import { PlainRow } from "../ui/plain-rows";
import { openLabel } from "./fault-copy";
import { useOpenFaultCount } from "./use-open-fault-count";

/** E-H03: «Fallas de equipos · N abiertas» under «Cancelar una clase». */
export function EquipmentFaultsRow() {
  const navigation = useNavigation<{ navigate: (screen: "EquipmentFaults") => void }>();
  const count = useOpenFaultCount();
  return (
    <PlainRow
      label="Fallas de equipos"
      onPress={() => navigation.navigate("EquipmentFaults")}
      testID="schedule-equipment-faults"
      value={openLabel(count)}
    />
  );
}
