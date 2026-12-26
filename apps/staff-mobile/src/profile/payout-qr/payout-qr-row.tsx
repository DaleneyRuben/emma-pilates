import { getGetOwnPayoutQrQueryKey, useGetOwnPayoutQr } from "@pilates/api-contracts";
import { useRefetchOnFocus, spacing } from "@pilates/mobile-core";

import { readFailed } from "../../query-reads";
import { useStaffFetcher } from "../../staff-fetcher";
import { unknownFigure } from "../../ui/home-tile";
import { ProfileRow } from "../profile-row";
import { payoutQrRowValue } from "./payout-qr-copy";

const payoutQrKeys = [getGetOwnPayoutQrQueryKey()];

/**
 * FIX-072: the payout QR, in Perfil for every role («Tu QR
 * de cobro», follow-up 293) and, since E8, last on the «Mis pagos» tab («Mi
 * QR de cobro», E-M01).
 */
export function PayoutQrRow({
  label = "Tu QR de cobro",
  onPress,
}: {
  label?: string;
  onPress: () => void;
}) {
  const fetcher = useStaffFetcher();
  const payoutQr = useGetOwnPayoutQr({ fetcher, query: { refetchOnMount: "always" } });
  // Test session (item 4): a tab stays mounted, so a problem reported while
  // she was elsewhere shows when Perfil comes back into view.
  useRefetchOnFocus(payoutQrKeys);
  // Unknown is not a QR in order, which shows no value.
  const value =
    payoutQr.data?.status === 200
      ? payoutQrRowValue(payoutQr.data.data.payoutQr)
      : readFailed(payoutQr)
        ? { text: unknownFigure, tone: undefined }
        : undefined;
  return (
    <ProfileRow
      detail={value?.tone === "error" ? value.text : undefined}
      icon="qr"
      label={label}
      onPress={onPress}
      testID="profile-payout-qr"
      value={value?.tone === "error" ? undefined : value?.text}
      valueTone={value?.tone}
    />
  );
}

PayoutQrRow.rowLine = 40 + spacing.smLg;
