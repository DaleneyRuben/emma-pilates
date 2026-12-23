import { EmptyState, spacing } from "@pilates/mobile-core";
import {
  NavigationContext,
  useNavigation,
  type NavigationProp,
  type ParamListBase,
} from "@react-navigation/native";
import { useMemo } from "react";
import { StyleSheet, View } from "react-native";

import { HealthPauseDetailScreen } from "../health-pause/health-pause-detail-screen";
import { HealthPauseReviewScreen } from "../health-pause/health-pause-review-screen";
import { ChangeHealthPauseScreen, HealthPauseScreen } from "../health-pause/health-pause-screen";
import { pausedClientOf } from "../health-pause/use-health-pause";
import { InClientPanel, useAssistantWorkspace, type ClientPanel } from "./assistant-workspace";
import { ClientBookingsScreen } from "./client-bookings-screen";
import { ClientHistoryScreen } from "./client-history-screen";
import { ClientOverviewScreen } from "./client-overview-screen";

const panelViews: Record<string, ClientPanel["view"]> = {
  ClientBookings: "bookings",
  ClientHistory: "history",
  ClientOverview: "overview",
  HealthPause: "pause",
  ChangeHealthPause: "pauseChange",
  HealthPauseDetail: "pauseDetail",
  HealthPauseReview: "pauseReview",
};

/**
 * What «‹» shows from each view: her file, except between the steps of a
 * health pause, where the dates get back what she had filled in.
 */
export function panelBehind(panel: ClientPanel): ClientPanel | null {
  if (panel.view === "overview") return null;
  if (panel.view === "pauseReview") {
    const { draft, pause } = panel;
    const client = pausedClientOf(panel);
    return pause === undefined
      ? { view: "pause", ...client, draft }
      : { view: "pauseChange", ...client, draft, pauseId: pause.id };
  }
  if (panel.view === "pauseChange") {
    return { view: "pauseDetail", ...pausedClientOf(panel), pauseId: panel.pauseId };
  }
  return { view: "overview", clientId: panel.clientId };
}

// The tablet detail panel. The Client screens keep calling navigation as on a
// phone; moves between overview, Bookings, and history stay in the panel and
// everything else goes to the Assistant stack as a full screen.
export function ClientDetailPanel() {
  const parent = useNavigation<NavigationProp<ParamListBase>>();
  const { opened, panel, show } = useAssistantWorkspace();

  const navigation = useMemo(() => {
    const navigate = (name: string, params?: Record<string, unknown>) => {
      const view = panelViews[name];
      if (view === undefined) {
        parent.navigate(name, params);
        return;
      }
      show({ ...(params ?? {}), view } as ClientPanel);
    };
    return {
      ...parent,
      goBack: () => show(panel === null ? null : panelBehind(panel)),
      navigate,
      popTo: navigate,
      popToTop: () => show(null),
      setParams: (params: Record<string, unknown>) =>
        panel === null ? undefined : show({ ...panel, ...params } as ClientPanel),
    } as unknown as NavigationProp<ParamListBase>;
  }, [panel, parent, show]);

  if (panel === null) {
    return (
      <View style={styles.empty}>
        {/* Board E-C01T (`vacio`): the prompt alone on a white card. */}
        <EmptyState
          icon="person"
          title="Selecciona una clienta para ver sus detalles"
          testID="client-panel-empty-card"
          variant="panel"
        />
      </View>
    );
  }

  // A reopened invitation (S05, same email) remounts the overview already shown.
  const reopened = panel.view === "overview" && panel.reopened === true;
  const key = `${panel.view}:${panel.clientId}${reopened ? `:${opened}` : ""}`;
  return (
    <InClientPanel value>
      <NavigationContext.Provider value={navigation}>
        {panel.view === "overview" ? (
          <ClientOverviewScreen key={key} route={{ params: panel }} />
        ) : panel.view === "bookings" ? (
          <ClientBookingsScreen key={key} route={{ params: panel }} />
        ) : panel.view === "history" ? (
          <ClientHistoryScreen key={key} route={{ params: panel }} />
        ) : panel.view === "pause" ? (
          <HealthPauseScreen key={key} route={{ params: panel }} />
        ) : panel.view === "pauseChange" ? (
          <ChangeHealthPauseScreen key={key} route={{ params: panel }} />
        ) : panel.view === "pauseDetail" ? (
          <HealthPauseDetailScreen key={key} route={{ params: panel }} />
        ) : (
          <HealthPauseReviewScreen key={key} route={{ params: panel }} />
        )}
      </NavigationContext.Provider>
    </InClientPanel>
  );
}

const styles = StyleSheet.create({
  empty: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
    margin: spacing.lg,
    padding: spacing.xl,
  },
});
