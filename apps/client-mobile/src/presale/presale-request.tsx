import {
  getGetCurrentClientHomeQueryKey,
  getGetCurrentClientProfileQueryKey,
  requestCurrentClientPresaleInterest,
  useGetCurrentClientHome,
  useGetCurrentClientProfile,
  type getCurrentClientHomeResponse,
  type getCurrentClientProfileResponse,
} from "@pilates/api-contracts";
import { BrandToast, usePushNotifications, useTransientNotice } from "@pilates/mobile-core";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { useClientFetcher } from "../client-fetcher";
import { needsPhone, PhoneSheet } from "../home/phone-prompt";
import { paymentPermissionCopy } from "../payments/payment-screen";
import { PlanFrame, type PlanFrameProps } from "../plans/plan-frame";
import { ComingSoonWelcome } from "./coming-soon";
import { ComingSoonHomeStage } from "./coming-soon-home";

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
export function usePresaleRequest() {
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
  const homeKey = getGetCurrentClientHomeQueryKey();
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
      // Review of PR #458: a read already under way must not bring the
      // button back, and a home not read yet reads the saved request.
      await queryClient.cancelQueries({ queryKey: homeKey });
      queryClient.setQueryData<getCurrentClientHomeResponse>(homeKey, (current) =>
        current?.status === 200
          ? { ...current, data: { ...current.data, presaleInterestRequested: true } }
          : current,
      );
      void queryClient.invalidateQueries({ queryKey: homeKey });
      // Her mobile as it stands now, not as it was when the screen drew.
      const latest = queryClient.getQueryData<getCurrentClientProfileResponse>(
        getGetCurrentClientProfileQueryKey(),
      );
      const stored = latest?.status === 200 ? latest.data.phone : client?.phone;
      if (stored !== undefined && needsPhone(stored)) setPhoneOpen(true);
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
          onClose={() => setPhoneOpen(false)}
          // C08m4 follows once C08m3 has slid away, saved or not.
          onDismissed={() => offerPermission(presalePermissionCopy)}
          open={phoneOpen}
        />
      )}
      {failure === null ? null : <BrandToast brief failed title={failure} />}
    </>
  );

  return { asked, busy, ask: () => void ask(), sheets };
}

/** C02m / C02m2: Inicio while no Plan is visible, its sheets over the page. */
export function PresaleHomeStage({ onSeeWhatsComing }: { onSeeWhatsComing: () => void }) {
  const { asked, busy, ask, sheets } = usePresaleRequest();
  return (
    <>
      <ComingSoonHomeStage
        asked={asked}
        busy={busy}
        onAsk={ask}
        onSeeWhatsComing={onSeeWhatsComing}
      />
      {sheets}
    </>
  );
}

/** C08m–C08m4: Elige tu plan while no Plan is visible, its sheets over the page. */
export function PresaleWelcome({ frame }: { frame: Omit<PlanFrameProps, "children" | "title"> }) {
  const { asked, busy, ask, sheets } = usePresaleRequest();
  return (
    <PlanFrame
      {...frame}
      notice={
        <>
          {sheets}
          {frame.notice}
        </>
      }
      title="comingSoon"
    >
      <ComingSoonWelcome asked={asked} busy={busy} layout={frame.layout} onAsk={ask} />
    </PlanFrame>
  );
}
