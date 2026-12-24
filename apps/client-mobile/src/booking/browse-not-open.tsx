import { getGetStudioRulesQueryKey, useGetCurrentClientSubscription } from "@pilates/api-contracts";
import {
  bookingNoticeLine,
  illustrations,
  OutlinedButton,
  Screen,
  ScreenHeader,
  StateScreen,
  useRefetchOnFocus,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";

import { useClientFetcher } from "../client-fetcher";
import { formatCivilDate } from "../home/home-format";
import { usePaymentStanding } from "../payments/payment-standing";

/**
 * Reservar before the studio opens booking (owner, 2026-12-23, boards AP):
 * the opening day and nothing to look through. Only who has no Plan, nor one
 * in review, is sent to choose hers.
 */
export function BrowseNotOpen({ openingDate }: { openingDate: string }) {
  const fetcher = useClientFetcher();
  const navigation = useNavigation<{ navigate: (screen: "Plans") => void }>();
  const subscription = useGetCurrentClientSubscription({ fetcher });
  // The tab stays mounted: she comes back to it from the notice.
  useRefetchOnFocus([getGetStudioRulesQueryKey()]);
  const { failed, pending, standing } = usePaymentStanding(fetcher);
  const status = subscription.data?.status === 200 ? subscription.data.data.status : undefined;
  const without =
    status !== undefined &&
    status !== "active" &&
    status !== "expiring_soon" &&
    !pending &&
    !failed &&
    standing.kind !== "in_review";
  return (
    <Screen>
      <ScreenHeader testID="browse-header" title="Reservar" />
      <StateScreen
        illustration={illustrations.side}
        note={without ? "Elige tu plan y te avisaremos cuando puedas reservar." : bookingNoticeLine}
        testID="browse-not-open"
        title={`Abrimos el ${formatCivilDate(openingDate)}`}
      >
        {without ? (
          <OutlinedButton label="Ver los planes" onPress={() => navigation.navigate("Plans")} />
        ) : null}
      </StateScreen>
    </Screen>
  );
}
