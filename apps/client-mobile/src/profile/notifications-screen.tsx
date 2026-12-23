import { useGetCurrentClientSubscription } from "@pilates/api-contracts";
import {
  boliviaCivilDate,
  bookingClosedUntil,
  bookingOpensOn,
  bookingWindowDays,
  NotificationsScreen,
  planToStart,
  useStudioRules,
} from "@pilates/mobile-core";
import { useNavigation, useNavigationState } from "@react-navigation/native";

import { useClientFetcher } from "../client-fetcher";
import { useGoogleReviewAction } from "../notifications/google-review";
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
  const subscription = useGetCurrentClientSubscription({ fetcher });
  const googleReviewAction = useGoogleReviewAction(fetcher);
  const studioRules = useStudioRules(fetcher);
  const windowDays = bookingWindowDays(studioRules);
  const ahead = planToStart(subscription.data?.status === 200 ? subscription.data.data : undefined);
  const cannotBookYet =
    bookingClosedUntil(studioRules) !== null ||
    (ahead !== null && bookingOpensOn(ahead.startsOn, windowDays) > boliviaCivilDate(new Date()));

  return (
    <NotificationsScreen
      actionFor={(notification) => {
        const action = clientNotificationAction(notification, cannotBookYet);
        return action === null
          ? googleReviewAction(notification)
          : { label: action.label, onPress: () => navigation.navigate(...action.route) };
      }}
      fetcher={fetcher}
      backLabel={backLabel}
      onBack={() => navigation.goBack()}
      onOpen={(notification) => {
        const route = clientNotificationDestination(
          notification.destinationType ?? null,
          notification.type,
          notification.destinationId,
        );
        if (route !== null) navigation.navigate(...route);
      }}
    />
  );
}
