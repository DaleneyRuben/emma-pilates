import {
  getGetCurrentClientReferralsQueryKey,
  useGetCurrentClientReferrals,
} from "@pilates/api-contracts";
import {
  BrandToast,
  Chevron,
  QueryFailure,
  Text,
  usePullToRefresh,
  useRefetchOnFocus,
  useStudioRules,
  useTransientNotice,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useState } from "react";
import { Pressable, Share, StyleSheet } from "react-native";

import { useClientFetcher } from "../client-fetcher";
import { useBackLabel } from "../ui/back-label";
import { InviteCodeCard } from "./invite-code-card";
import { monthLine, shareMessage } from "./invite-copy";
import { InviteFrame, useInviteLayout } from "./invite-frame";
import { InviteLoading } from "./payment-loading";

const noticeMilliseconds = 3000;

/** «Invita a una amiga» (follow-up 356): two friends, what she wins, her code. */
export function ReferralsScreen() {
  const navigation = useNavigation<{
    goBack: () => void;
    navigate: (route: "Invitees" | "Plans") => void;
  }>();
  const fetcher = useClientFetcher();
  const layout = useInviteLayout();
  const referrals = useGetCurrentClientReferrals({
    fetcher,
    query: { refetchOnMount: "always" },
  });
  const studioLimit = useStudioRules(fetcher)?.invitesPerHostPerMonth;
  const queryKeys = [getGetCurrentClientReferralsQueryKey()];
  useRefetchOnFocus(queryKeys);
  const refreshControl = usePullToRefresh(queryKeys);
  const [notice, setNotice] = useState<string | undefined>();
  const toast = useTransientNotice(notice, noticeMilliseconds, () => setNotice(undefined));
  const frame = { backLabel: useBackLabel(), layout, onBack: () => navigation.goBack() };

  if (referrals.isPending) {
    return (
      <InviteFrame {...frame}>
        <InviteLoading />
      </InviteFrame>
    );
  }
  if (referrals.isError || referrals.data.status !== 200) {
    return (
      <InviteFrame {...frame}>
        <QueryFailure
          label="No pudimos cargar tus invitaciones."
          onRetry={() => void referrals.refetch()}
        />
      </InviteFrame>
    );
  }

  // An API from before walkthrough n.º 22 sends no `codeActive`: share as before.
  const { codeActive = true, referralCode, referrals: referred } = referrals.data.data;
  const line = monthLine(referrals.data.data, studioLimit);

  return (
    <InviteFrame
      {...frame}
      notice={
        toast === null ? null : <BrandToast onClose={() => setNotice(undefined)} title={toast} />
      }
      refreshControl={refreshControl}
    >
      <InviteCodeCard
        active={codeActive}
        code={referralCode}
        fetcher={fetcher}
        layout={layout}
        onChanged={() => {
          setNotice("Código actualizado");
          void referrals.refetch();
        }}
        onCopied={() => setNotice("Código copiado")}
        onPurchase={() => navigation.navigate("Plans")}
        onShare={() => void Share.share({ message: shareMessage(referralCode) })}
      />
      {line === null ? null : (
        <Text
          accessibilityLabel={line.join(" ")}
          style={styles.month}
          testID="invite-month"
          variant="cuerpo"
        >
          {/* One short sentence fits a phone's line; the others take one each. */}
          {line.join(layout.column === undefined && line.join(" ").length > 40 ? "\n" : " ")}
        </Text>
      )}
      {/* C16h: without a paid Plan and nobody invited, no «Tus invitadas». */}
      {!codeActive && referred.length === 0 ? null : (
        <Pressable
          accessibilityLabel={
            referred.length === 0 ? "Tus invitadas" : `Tus invitadas, ${referred.length}`
          }
          accessibilityRole="button"
          onPress={() => navigation.navigate("Invitees")}
          style={({ pressed }) => [styles.invitees, pressed && styles.pressed]}
          testID="invitees-row"
        >
          <Text style={styles.inviteesLabel} variant="titulo-regla">
            Tus invitadas
          </Text>
          {referred.length === 0 ? null : <Text variant="titulo-regla">{referred.length}</Text>}
          <Chevron size={18} />
        </Pressable>
      )}
    </InviteFrame>
  );
}

const styles = StyleSheet.create({
  invitees: { alignItems: "center", flexDirection: "row", gap: 8, minHeight: 44 },
  inviteesLabel: { flex: 1 },
  month: { marginTop: 10, textAlign: "center" },
  pressed: { opacity: 0.7 },
});
