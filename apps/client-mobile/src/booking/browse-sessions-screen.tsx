import {
  bookingClosedUntil,
  Screen,
  ScreenHeader,
  spacing,
  useStudioRules,
  useWideScreen,
} from "@pilates/mobile-core";

import { useNavigation } from "@react-navigation/native";
import { StyleSheet, View } from "react-native";

import { useClientFetcher } from "../client-fetcher";
import { BranchLine } from "./browse-filters";
import {
  BrowseBody,
  BrowseBranchSheet,
  BrowseDays,
  BrowseOtherDate,
  BrowseTypes,
} from "./browse-parts";
import { BrowseNotOpen } from "./browse-not-open";
import { BrowseSplit } from "./browse-split";
import { type BrowseOpening, useBrowseSessions } from "./use-browse-sessions";

type BrowseNavigation = {
  navigate: {
    (screen: "SessionDetail", params: { sessionId: string }): void;
    (screen: "Subscription"): void;
  };
};

type BrowseRoute = { params?: BrowseOpening };

export function BrowseSessionsScreen({ route }: { route?: BrowseRoute }) {
  const closedUntil = bookingClosedUntil(useStudioRules(useClientFetcher()));
  if (closedUntil !== null) return <BrowseNotOpen openingDate={closedUntil} />;
  return <BrowseSessions route={route} />;
}

function BrowseSessions({ route }: { route?: BrowseRoute }) {
  const navigation = useNavigation<BrowseNavigation>();
  const state = useBrowseSessions(route?.params);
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
      <View style={styles.classes}>
        <BrowseTypes state={state} />
        <BrowseBody
          onOpen={(sessionId) => navigation.navigate("SessionDetail", { sessionId })}
          onOpenFreeze={openFreeze}
          state={state}
        />
      </View>
      <BrowseOtherDate state={state} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  classes: { flex: 1, gap: spacing.md },
  // C03: the header and the strip already leave 10 under the days (audit 1-44).
  screen: { gap: 0 },
  // 03T: the split starts right under the band and reaches the tab bar.
  wideScreen: { gap: 0, paddingBottom: 0 },
});
