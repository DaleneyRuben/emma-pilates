import { getGetOwnReferralCodeQueryKey, useGetOwnReferralCode } from "@pilates/api-contracts";
import {
  BrandToast,
  FootScrollView,
  LoadingState,
  QueryFailure,
  referralInviteLink,
  Screen,
  ShareableReferralCodeCard,
  spacing,
  Text,
  useRefetchOnFocus,
  useTransientNotice,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useState } from "react";
import { Share, StyleSheet, View } from "react-native";

import { useStaffFetcher } from "../staff-fetcher";
import { BackBar } from "../ui/back-bar";
import { bodyScroll, RowCard } from "../ui/card-pieces";
import { ReviewColumn } from "../ui/review-column";

const noticeMilliseconds = 3000;

// E-F13: the link brings her code with it (walkthrough n.º 26).
const steps = [
  "Compartes tu código o tu enlace con tus clientas",
  "Ella instala la app y crea su cuenta con tu código",
  "Queda registrada como tu clienta",
] as const;

// E-F22: the system's own share sheet. A Trainer's code gives no free class.
const shareMessage = (code: string): string =>
  `Crea tu cuenta en Emma Pilates Studio con mi código ${code}. ${referralInviteLink(code)}`;

/**
 * S30 «Tu código de referido» (follow-up 229; E-F13, E-F21, E-F22): the
 * Trainer's own code on one 600 card with copy, share and «Editar código».
 */
export function StaffReferralCodeScreen() {
  const navigation = useNavigation<{ goBack: () => void }>();
  const fetcher = useStaffFetcher();
  const own = useGetOwnReferralCode({ fetcher, query: { refetchOnMount: "always" } });
  useRefetchOnFocus([getGetOwnReferralCodeQueryKey()]);
  const [notice, setNotice] = useState<string | undefined>();
  const toast = useTransientNotice(notice, noticeMilliseconds, () => setNotice(undefined));
  const header = (
    <BackBar
      column
      back="Perfil"
      onBack={() => navigation.goBack()}
      title="Tu código de referido"
    />
  );

  if (own.isPending) {
    return (
      <Screen style={styles.screen}>
        {header}
        <LoadingState label="Cargando tu código" />
      </Screen>
    );
  }
  const code = own.data?.status === 200 ? own.data.data.referralCode : null;
  if (own.isError || code === null) {
    return (
      <Screen style={styles.screen}>
        {header}
        <QueryFailure label="No pudimos cargar tu código." onRetry={() => void own.refetch()} />
      </Screen>
    );
  }

  return (
    <Screen style={styles.screen}>
      {header}
      <ReviewColumn>
        <FootScrollView contentContainerStyle={bodyScroll.content} style={bodyScroll.scroll}>
          <ShareableReferralCodeCard
            code={code}
            fetcher={fetcher}
            invitees="clientas"
            onChanged={() => setNotice("Código actualizado")}
            onCopied={() => setNotice("Código copiado")}
            onShare={() => void Share.share({ message: shareMessage(code) })}
          />
          <RowCard heading="Cómo funciona" inset="fact" headingRoom={spacing.xxs}>
            {steps.map((step, index) => (
              <View key={step} style={styles.row} testID="referral-step">
                <Text style={styles.number} variant="cifra">
                  {String(index + 1)}
                </Text>
                <Text style={styles.label} variant="cuerpo">
                  {step}
                </Text>
              </View>
            ))}
          </RowCard>
        </FootScrollView>
      </ReviewColumn>
      {toast === null ? null : <BrandToast onClose={() => setNotice(undefined)} title={toast} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: { flex: 1 },
  // FIX-089: the step number stands alone in `cifra`, with no disc behind it.
  number: { width: 24 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 52,
    paddingVertical: spacing.sm,
  },
  screen: { paddingHorizontal: spacing.lg },
});
