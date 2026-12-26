import { getGetStudioRulesQueryKey } from "@pilates/api-contracts";
import { useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";

/** The API starts no purchase while the studio has no opening date (booking ADR-0022). */
export const openingDateNotSet = "opening_date_not_set";

/**
 * The studio took its opening date away before she started the purchase: with
 * the rules read again, Elige tu plan says «Muy pronto», or opens the purchase
 * she had already started.
 */
export function useOpeningRemoved() {
  const navigation = useNavigation<{
    getState: () => { index: number };
    navigate: (screen: "Plans", params: { rejectedPlanGone: true }) => void;
    popTo: (screen: "Plans", params: { rejectedPlanGone: true }) => void;
  }>();
  const queryClient = useQueryClient();
  return async () => {
    await queryClient.invalidateQueries({ queryKey: getGetStudioRulesQueryKey() });
    // A rejected payment would keep her on its own screen.
    const params = { rejectedPlanGone: true } as const;
    // Popping from a tab's first page would replace it: no way back, no tab bar.
    if (navigation.getState().index === 0) navigation.navigate("Plans", params);
    else navigation.popTo("Plans", params);
  };
}
