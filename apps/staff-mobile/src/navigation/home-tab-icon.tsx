import { UnreadCountPill } from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { useContactCount } from "../coordinator/use-contact-count";
import { StaffTabIcon } from "./staff-tab-icon";

// E-K06: the Coordinator's «Inicio» carries how many Clients wait for a
// contact, the badge «Para contactar» had while it was a tab.
export function ContactsHomeTabIcon({ color, focused }: { color: string; focused: boolean }) {
  const { count = 0 } = useContactCount();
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
  // Its own width, for the pill to keep «9+» on one line at any text size: an
  // absolute box with none is never wider than its parent, the 22 pt icon.
  badge: { alignItems: "flex-start", left: 14, position: "absolute", top: -6, width: 48 },
});
