import { useListClientHealthPauses } from "@pilates/api-contracts";
import { useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";

import { useInClientPanel } from "../assistant/assistant-workspace";
import { firstNameOf } from "../coordinator/contact-list-copy";
import type {
  ChangeHealthPauseParams,
  HealthPauseDetailParams,
  HealthPauseParams,
  HealthPauseReviewParams,
  PausedClient,
} from "../navigation/staff-route-params";
import { useStaffFetcher } from "../staff-fetcher";

export type PauseNavigation = {
  getState: () => { routes: readonly { name: string }[] };
  goBack: () => void;
  navigate: {
    (screen: "ChangeHealthPause", params: ChangeHealthPauseParams): void;
    (screen: "HealthPause", params: HealthPauseParams): void;
    (screen: "HealthPauseDetail", params: HealthPauseDetailParams): void;
    (screen: "HealthPauseReview", params: HealthPauseReviewParams): void;
    (
      screen: "PaymentsTab",
      params: { initial: false; params: { paymentId: string }; screen: "ReviewPayment" },
    ): void;
  };
  popTo: {
    (screen: "ClientOverview", params: { clientId: string; pauseNotice?: string }): void;
    (screen: "Freezes", params: { notice?: string }): void;
  };
};

export const pausedClientOf = ({ clientId, clientName, clientPhoto }: PausedClient) => ({
  clientId,
  clientName,
  clientPhoto,
});

/** Her health pauses, read again each time a step opens. */
export function useClientHealthPauses(clientId: string, enabled = true) {
  const fetcher = useStaffFetcher();
  const query = useListClientHealthPauses(clientId, {
    fetcher,
    query: { enabled, refetchOnMount: "always" },
  });
  return { list: query.data?.status === 200 ? query.data.data : null, query };
}

/**
 * Once a pause is given, changed or ended everything about her is read again
 * and the step returns to where it was opened from: her file, or Pausas.
 */
export function useLeavePause({ clientId, clientName }: PausedClient) {
  const navigation = useNavigation<PauseNavigation>();
  const queryClient = useQueryClient();
  const inPanel = useInClientPanel();
  return (notified: boolean) => {
    void queryClient.invalidateQueries();
    const notice = notified ? `Le avisamos a ${firstNameOf(clientName)}.` : undefined;
    if (inPanel || navigation.getState().routes.some(({ name }) => name === "ClientOverview")) {
      navigation.popTo("ClientOverview", { clientId, pauseNotice: notice });
    } else {
      navigation.popTo("Freezes", { notice });
    }
  };
}
