import { ChangePasswordScreen } from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";

import { useStaffFetcher } from "../staff-fetcher";
import type { StaffProfileParams } from "./staff-profile-screen";
import { usePreviousScreenLabel } from "../ui/previous-screen-label";

type ChangePasswordNavigation = {
  goBack: () => void;
  navigate: (screen: "Profile", params: StaffProfileParams) => void;
};

export function StaffChangePasswordScreen() {
  const navigation = useNavigation<ChangePasswordNavigation>();
  const backLabel = usePreviousScreenLabel();
  const fetcher = useStaffFetcher();

  return (
    <ChangePasswordScreen
      backLabel={backLabel}
      fetcher={fetcher}
      onBack={() => navigation.goBack()}
      onSaved={() => navigation.navigate("Profile", { passwordChanged: true })}
    />
  );
}
