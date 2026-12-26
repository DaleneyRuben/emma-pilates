import { getGetStudioRulesQueryKey } from "@pilates/api-contracts";
import { useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";

/** The API sells no Plan while the studio has no opening date (booking ADR-0022). */
export const openingDateNotSet = "opening_date_not_set";

/**
 * The studio took its opening date away while she was buying: with the rules
 * read again, Elige tu plan says «Muy pronto» in place of the purchase.
 */
export function useOpeningRemoved() {
  const navigation = useNavigation<{
    popTo: (screen: "Plans", params: { rejectedPlanGone: true }) => void;
  }>();
  const queryClient = useQueryClient();
  return async () => {
    await queryClient.invalidateQueries({ queryKey: getGetStudioRulesQueryKey() });
    // A rejected payment would keep her on its own screen.
    navigation.popTo("Plans", { rejectedPlanGone: true });
  };
}
