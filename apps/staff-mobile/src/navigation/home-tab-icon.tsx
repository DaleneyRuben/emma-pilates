import { useListContactAlerts } from "@pilates/api-contracts";
import { UnreadCountPill } from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { useStaffFetcher } from "../staff-fetcher";
import { StaffTabIcon } from "./staff-tab-icon";

// E-K06: the Coordinator's «Inicio» carries how many Clients wait for a
// contact, the badge «Para contactar» had while it was a tab.
export function ContactsHomeTabIcon({ color, focused }: { color: string; focused: boolean }) {
  const fetcher = useStaffFetcher();
  const alerts = useListContactAlerts({ fetcher });
  const count = alerts.data?.status === 200 ? alerts.data.data.totalItems : 0;
  return (
    <View>
      <StaffTabIcon color={color} focused={focused} name="home" />
      <View pointerEvents="none" style={styles.badge}>
        {/* Board E-K06: a white ring on the bar, a 600 one on the open tab. */}
        <UnreadCountPill
          count={count}
          inverted={focused}
          ring={!focused}
          testID="contact-list-count"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { left: 14, position: "absolute", top: -6 },
});
