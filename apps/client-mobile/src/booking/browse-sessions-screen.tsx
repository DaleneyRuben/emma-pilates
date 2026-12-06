import { Screen, ScreenHeader, spacing, useWideScreen } from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { StyleSheet } from "react-native";

import { BranchLine } from "./browse-filters";
import {
  BrowseBody,
  BrowseBranchSheet,
  BrowseDays,
  BrowseOtherDate,
  BrowseTypes,
} from "./browse-parts";
import { BrowseSplit } from "./browse-split";
import { useBrowseSessions } from "./use-browse-sessions";

type BrowseNavigation = {
  navigate: {
    (screen: "SessionDetail", params: { sessionId: string }): void;
    (screen: "Subscription"): void;
  };
};

export function BrowseSessionsScreen({ route }: { route?: { params?: { openedAt?: number } } }) {
  const navigation = useNavigation<BrowseNavigation>();
  const state = useBrowseSessions();
  const wide = useWideScreen();
  const openFreeze = () => navigation.navigate("Subscription");

  if (wide) {
    return (
      <Screen style={styles.wideScreen}>
        {/* R3-1: «Reservar otra clase» opens the split with no class chosen. */}
        <BrowseSplit key={route?.params?.openedAt ?? 0} onOpenFreeze={openFreeze} state={state} />
        <BrowseOtherDate state={state} />
      </Screen>
    );
  }

  return (
    <Screen style={styles.screen}>
      {/* C03r (M17): the band holds the Branch and the days, no weekly count. */}
      <ScreenHeader testID="browse-header" title="Reservar">
        {state.selectedBranch ? (
          <BranchLine
            count={state.branchList.length}
            name={state.selectedBranch.name}
            onToggle={() => state.setChoosingBranch((open) => !open)}
            open={state.choosingBranch}
          />
        ) : null}
        <BrowseDays state={state} />
      </ScreenHeader>
      <BrowseBranchSheet state={state} />
      <BrowseTypes state={state} />
      <BrowseBody
        onOpen={(sessionId) => navigation.navigate("SessionDetail", { sessionId })}
        onOpenFreeze={openFreeze}
        state={state}
      />
      <BrowseOtherDate state={state} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { gap: spacing.md },
  // 03T: the split starts right under the band and reaches the tab bar.
  wideScreen: { gap: 0, paddingBottom: 0 },
});
