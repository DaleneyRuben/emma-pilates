import {
  NavigationContext,
  useNavigation,
  type NavigationProp,
  type ParamListBase,
} from "@react-navigation/native";
import { useMemo, useState } from "react";

import type {
  ChangeHealthPauseParams,
  HealthPauseDetailParams,
  HealthPauseReviewParams,
} from "../navigation/staff-route-params";
import { HealthPauseDetailScreen } from "./health-pause-detail-screen";
import { HealthPauseReviewScreen } from "./health-pause-review-screen";
import { ChangeHealthPauseScreen } from "./health-pause-screen";
import { BesideList } from "./pause-parts";
import { pausedClientOf } from "./use-health-pause";

type Step =
  | { name: "ChangeHealthPause"; params: ChangeHealthPauseParams }
  | { name: "HealthPauseReview"; params: HealthPauseReviewParams };

/** The dates behind a review, with what she had filled in. */
const changeBehind = (review: HealthPauseReviewParams, pauseId: string): Step => ({
  name: "ChangeHealthPause",
  params: { ...pausedClientOf(review), draft: review.draft, pauseId },
});

/**
 * E-D45T: a health pause beside the Pausas list. Changing it and its review
 * stay in the panel (E-C22T, E-C22bT), as they do from her file; «‹» walks
 * the steps back, then opens her file, which it names. Saving returns to the
 * list with its notice.
 */
export function PauseDetailPanel({
  onClose,
  onErased,
  params,
}: {
  onClose: () => void;
  onErased: () => void;
  params: HealthPauseDetailParams;
}) {
  const parent = useNavigation<NavigationProp<ParamListBase>>();
  const [step, setStep] = useState<Step | null>(null);

  const navigation = useMemo(
    () =>
      ({
        ...parent,
        goBack: () => {
          if (step === null) {
            parent.navigate("ClientsTab", {
              screen: "ClientOverview",
              params: { clientId: params.clientId },
              initial: false,
            });
          } else {
            setStep(
              step.name === "HealthPauseReview" ? changeBehind(step.params, params.pauseId) : null,
            );
          }
        },
        navigate: (name: string, next?: object) => {
          if (name === "ChangeHealthPause" || name === "HealthPauseReview") {
            setStep({ name, params: next } as Step);
          } else {
            parent.navigate(name, next);
          }
        },
        popTo: (...args: Parameters<typeof parent.navigate>) => {
          setStep(null);
          onClose();
          (parent as unknown as { popTo: (...a: typeof args) => void }).popTo(...args);
        },
      }) as unknown as NavigationProp<ParamListBase>,
    [onClose, params.clientId, params.pauseId, parent, step],
  );

  return (
    <NavigationContext.Provider value={navigation}>
      <BesideList value>
        {step === null ? (
          <HealthPauseDetailScreen onErased={onErased} route={{ params }} />
        ) : step.name === "ChangeHealthPause" ? (
          <ChangeHealthPauseScreen route={step} />
        ) : (
          <HealthPauseReviewScreen route={step} />
        )}
      </BesideList>
    </NavigationContext.Provider>
  );
}
