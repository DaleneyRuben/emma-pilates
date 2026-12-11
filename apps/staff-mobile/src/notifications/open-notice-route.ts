import { StackActions } from "@react-navigation/native";

import type { StaffNotificationRoute } from "./notification-destinations";

type InboxNavigation = {
  dispatch: (action: ReturnType<typeof StackActions.popTo>) => void;
  getParent: () => { getState: () => { index: number; routes: { name: string }[] } } | undefined;
  navigate: (...route: StaffNotificationRoute) => void;
};

/**
 * Opens a notice's destination from the inbox. Tester A4 (b): when the inbox
 * sits in the destination's own tab (the bell on Mi agenda), the destination
 * takes the inbox's place, so its back control goes to the screen the bell
 * was on, the one the boards name («‹ Agenda»), as it does from another tab.
 */
export function openNoticeRoute(navigation: InboxNavigation, route: StaffNotificationRoute) {
  const [tab, target] = route;
  const tabs = navigation.getParent()?.getState();
  if (tabs?.routes[tabs.index]?.name === tab) {
    navigation.dispatch(
      StackActions.popTo(target.screen, "params" in target ? target.params : undefined),
    );
    return;
  }
  navigation.navigate(...route);
}
