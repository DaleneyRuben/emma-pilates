import { useListClientHealthPauses } from "@pilates/api-contracts";
import { useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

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
    (
      screen: "ClientOverview",
      params: { clientId: string; pauseNotice?: string; pauseSavedAt: number },
    ): void;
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
  // A later read that fails keeps the last answer, and with it what she is writing.
  const answer = query.data?.status === 200 ? query.data.data : null;
  const [last, setLast] = useState({ answer, clientId });
  if (last.clientId !== clientId || (answer !== null && last.answer !== answer)) {
    setLast({ answer, clientId });
  }
  return { list: answer ?? (last.clientId === clientId ? last.answer : null), query };
}

/** Whether a step is still on screen when its answer arrives. */
export function useMounted() {
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  return mounted;
}

/**
 * Once a pause is given, changed or ended everything about her is read again
 * and the step returns to where it was opened from: her file, or Pausas.
 */
export function useLeavePause({ clientId, clientName }: PausedClient) {
  const navigation = useNavigation<PauseNavigation>();
  const queryClient = useQueryClient();
  const inPanel = useInClientPanel();
  const mounted = useMounted();
  return (notified: boolean) => {
    void queryClient.invalidateQueries();
    // She went elsewhere while it was saved: she stays there.
    if (!mounted.current) return;
    const notice = notified ? `Le avisamos a ${firstNameOf(clientName)}.` : undefined;
    if (inPanel || navigation.getState().routes.some(({ name }) => name === "ClientOverview")) {
      navigation.popTo("ClientOverview", {
        clientId,
        pauseNotice: notice,
        pauseSavedAt: Date.now(),
      });
    } else {
      navigation.popTo("Freezes", { notice });
    }
  };
}
