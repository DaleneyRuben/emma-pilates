import {
  getGetCurrentClientHomeQueryKey,
  requestCurrentClientPresaleInterest,
  useGetCurrentClientHome,
  useGetCurrentClientProfile,
  type getCurrentClientHomeResponse,
} from "@pilates/api-contracts";
import { BrandToast, usePushNotifications, useTransientNotice } from "@pilates/mobile-core";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { useClientFetcher } from "../client-fetcher";
import { needsPhone, PhoneSheet } from "../home/phone-prompt";
import { paymentPermissionCopy } from "../payments/payment-screen";
import { ComingSoonWelcome } from "./coming-soon";
import { ComingSoonHomeCard } from "./coming-soon-home";

export { ComingSoonShortcuts } from "./coming-soon-home";

// C08m4: C11n's offer with only the preventa title (follow-up 338b § 2.3).
export const presalePermissionCopy = {
  ...paymentPermissionCopy,
  title: "Te avisamos cuando empiece la preventa",
};

const failedNotice = "No pudimos guardar tu aviso. Inténtalo de nuevo.";

/**
 * Follow-up 338b § 2: «Avísame» saves her request first; then «Agrega tu
 * celular» (C08m3) if her mobile is missing or invalid, and, once that
 * closes either way, the notifications offer (C08m4), which the push
 * provider shows only while the system has never asked her.
 */
function usePresaleRequest() {
  const fetcher = useClientFetcher();
  const queryClient = useQueryClient();
  const home = useGetCurrentClientHome({ fetcher });
  const profile = useGetCurrentClientProfile({ fetcher });
  const { offerPermission } = usePushNotifications();
  const [busy, setBusy] = useState(false);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const failure = useTransientNotice(failed ? failedNotice : undefined, 5_000, () =>
    setFailed(false),
  );
  const client = profile.data?.status === 200 ? profile.data.data : null;
  const asked = home.data?.status === 200 && home.data.data.presaleInterestRequested;

  const ask = async () => {
    setBusy(true);
    setFailed(false);
    try {
      const response = await requestCurrentClientPresaleInterest(undefined, fetcher);
      if (response.status !== 204) {
        setFailed(true);
        return;
      }
      queryClient.setQueryData<getCurrentClientHomeResponse>(
        getGetCurrentClientHomeQueryKey(),
        (current) =>
          current?.status === 200
            ? { ...current, data: { ...current.data, presaleInterestRequested: true } }
            : current,
      );
      if (client !== null && needsPhone(client.phone)) setPhoneOpen(true);
      else offerPermission(presalePermissionCopy);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  const sheets = (
    <>
      {client === null ? null : (
        <PhoneSheet
          client={client}
          onClose={() => {
            setPhoneOpen(false);
            offerPermission(presalePermissionCopy);
          }}
          open={phoneOpen}
        />
      )}
      {failure === null ? null : <BrandToast brief title={failure} />}
    </>
  );

  return { asked, busy, ask: () => void ask(), sheets };
}

/** C02m / C02m2: Inicio's main card while no Plan is visible. */
export function PresaleHomeCard({ onSeeWhatsComing }: { onSeeWhatsComing: () => void }) {
  const { asked, busy, ask, sheets } = usePresaleRequest();
  return (
    <>
      <ComingSoonHomeCard
        asked={asked}
        busy={busy}
        onAsk={ask}
        onSeeWhatsComing={onSeeWhatsComing}
      />
      {sheets}
    </>
  );
}

/** C08m–C08m4: Elige tu plan while no Plan is visible. */
export function PresaleWelcome() {
  const { asked, busy, ask, sheets } = usePresaleRequest();
  return (
    <>
      <ComingSoonWelcome asked={asked} busy={busy} onAsk={ask} />
      {sheets}
    </>
  );
}
