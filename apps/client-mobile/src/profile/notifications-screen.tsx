import { NotificationsScreen } from "@pilates/mobile-core";
import { useNavigation, useNavigationState } from "@react-navigation/native";

import { useClientFetcher } from "../client-fetcher";
import {
  clientNotificationAction,
  type ClientNotificationActionRoute,
} from "../notifications/notification-actions";
import {
  clientNotificationDestination,
  type ClientNotificationRoute,
} from "../notifications/notification-destinations";

type NotificationsNavigation = {
  goBack: () => void;
  navigate: (...route: ClientNotificationRoute | ClientNotificationActionRoute) => void;
};

export function ClientNotificationsScreen() {
  const navigation = useNavigation<NotificationsNavigation>();
  // Rule 1: the back control names where she came from, the Inicio bell or Perfil.
  const backLabel = useNavigationState((state) => {
    const previous = state?.routes[state.index - 1]?.name;
    return previous === "Profile" ? "Perfil" : previous === "Home" ? "Inicio" : undefined;
  });
  const fetcher = useClientFetcher();

  return (
    <NotificationsScreen
      actionFor={(notification) => {
        const action = clientNotificationAction(notification);
        return action === null
          ? null
          : { label: action.label, onPress: () => navigation.navigate(...action.route) };
      }}
      fetcher={fetcher}
      backLabel={backLabel}
      onBack={() => navigation.goBack()}
      onOpen={(notification) => {
        const route = clientNotificationDestination(
          notification.destinationType ?? null,
          notification.type,
        );
        if (route !== null) navigation.navigate(...route);
      }}
    />
  );
}
