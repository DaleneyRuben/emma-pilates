import { getGetOwnPayoutQrQueryKey, useGetOwnPayoutQr } from "@pilates/api-contracts";
import {
  BrandToast,
  colors,
  FootScrollView,
  Glyph,
  LoadingState,
  NoticeRow,
  OutlinedButton,
  PrimaryButton,
  QueryFailure,
  radii,
  ReceiptUploadingRow,
  Screen,
  spacing,
  surfaces,
  Text,
  useRefetchOnFocus,
  useTransientNotice,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { useStaffFetcher } from "../../staff-fetcher";
import { usePreviousRouteName } from "../../ui/use-previous-route";
import { BackBar } from "../../ui/back-bar";
import { bodyScroll } from "../../ui/card-pieces";
import { PayoutQrCard } from "./payout-qr-card";
import { payoutQrProblemLine } from "./payout-qr-copy";
import { useSavePayoutQr } from "./use-save-payout-qr";

const noticeMilliseconds = 3000;

/** «Mi QR de cobro» (FIX-072, follow-up 276 option A), for every role. */
export function PayoutQrScreen() {
  const navigation = useNavigation<{ goBack: () => void }>();
  // E42: «‹ Perfil» or «‹ Mis pagos», by the screen it opened from.
  const previous = usePreviousRouteName();
  const backLabel =
    previous === "Profile" ? "Perfil" : previous === "MyPay" ? "Mis pagos" : undefined;
  const fetcher = useStaffFetcher();
  const own = useGetOwnPayoutQr({ fetcher, query: { refetchOnMount: "always" } });
  useRefetchOnFocus([getGetOwnPayoutQrQueryKey()]);
  const [notice, setNotice] = useState<string | undefined>();
  const toast = useTransientNotice(notice, noticeMilliseconds, () => setNotice(undefined));
  const flow = useSavePayoutQr(() => setNotice("Guardamos tu QR."));
  const header = (
    <BackBar back={backLabel} onBack={() => navigation.goBack()} title="Mi QR de cobro" />
  );

  if (own.isPending) {
    return (
      <Screen style={styles.screen}>
        {header}
        <LoadingState label="Cargando tu QR" />
      </Screen>
    );
  }
  if (own.isError || own.data.status !== 200) {
    return (
      <Screen style={styles.screen}>
        {header}
        <QueryFailure label="No pudimos cargar tu QR." onRetry={() => void own.refetch()} />
      </Screen>
    );
  }

  const qr = own.data.data.payoutQr;
  const flagged = qr !== null && qr.problem != null;
  const uploading = flow.uploading;
  const waiting = uploading === null ? undefined : "Espera a que termine de subir";

  return (
    <Screen style={styles.screen}>
      {header}
      <FootScrollView contentContainerStyle={bodyScroll.content} style={bodyScroll.scroll}>
        {flagged ? (
          // E-M08: what Administration reported, on a white card aviso.
          <View accessibilityRole="alert" style={styles.problem} testID="payout-qr-problem">
            <Glyph color={colors.text} name="alert" size={20} strokeWidth={1.6} />
            <View style={styles.bannerText}>
              <Text variant="titulo-fila">Tu QR tiene un problema</Text>
              <Text variant="cuerpo">{payoutQrProblemLine(qr.problem?.reason ?? null)}</Text>
            </View>
          </View>
        ) : (
          <View style={styles.intro}>
            <Text variant="cuerpo">
              Administración lo usa para pagarte tu sueldo. Si tu QR tiene algún problema, te
              avisaremos para que subas uno nuevo.
            </Text>
          </View>
        )}
        {uploading !== null ? (
          // E-M11: the Client app's upload row (C10u), «Subiendo tu QR».
          <View style={styles.uploading}>
            {"preparing" in uploading ? (
              <ReceiptUploadingRow testID="payout-qr-uploading" title="Preparando foto…" />
            ) : (
              <ReceiptUploadingRow
                localUri={uploading.localUri}
                percentBesideBar
                progress={uploading.progress}
                testID="payout-qr-uploading"
                title="Subiendo tu QR"
              />
            )}
          </View>
        ) : qr === null ? (
          // E-M10: the white dashed box opens the gallery, as «Subir mi QR» does.
          <Pressable
            accessibilityHint="Toca aquí para elegir la imagen del QR de tu banco desde tu galería."
            accessibilityLabel="Todavía no subiste tu QR de cobro"
            accessibilityRole="button"
            onPress={flow.start}
            style={({ pressed }) => [styles.empty, pressed && styles.pressed]}
            testID="payout-qr-empty"
          >
            <Glyph color={colors.primary} name="qr" size={40} strokeWidth={1.7} />
            <Text style={styles.center} variant="titulo-fila">
              Todavía no subiste tu QR de cobro
            </Text>
            <Text style={styles.center} variant="cuerpo">
              Toca aquí para elegir la imagen del QR de tu banco desde tu galería.
            </Text>
          </Pressable>
        ) : (
          <PayoutQrCard qr={qr} />
        )}
        {flow.failure === null ? null : (
          // E-M10a: the white aviso ruled in 200, its words in Destructivo 14/600.
          <NoticeRow
            danger
            message={flow.failure}
            strong
            style={styles.failure}
            testID="payout-qr-failure"
          />
        )}
        {/* Redesign (rule 27): the actions end the content, no footer panel. */}
        <View style={bodyScroll.end}>
          {qr === null || uploading !== null ? (
            <PrimaryButton
              disabled={uploading !== null}
              disabledReason={waiting}
              label="Subir mi QR"
              onPress={flow.start}
              testID="payout-qr-upload"
            />
          ) : flagged ? (
            <PrimaryButton label="Subir un QR nuevo" onPress={flow.start} testID="payout-qr-new" />
          ) : (
            <OutlinedButton label="Cambiar QR" onPress={flow.start} testID="payout-qr-change" />
          )}
        </View>
      </FootScrollView>
      {toast === null ? null : <BrandToast onClose={() => setNotice(undefined)} title={toast} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  bannerText: { flex: 1, gap: spacing.xxs },
  center: { textAlign: "center" },
  // E-M10: a white box with the 400 dashed outline.
  empty: {
    alignItems: "center",
    backgroundColor: colors.card,
    borderColor: colors.borderStrong,
    borderRadius: radii.card,
    borderStyle: "dashed",
    borderWidth: 1.5,
    gap: spacing.sm,
    paddingHorizontal: spacing.xlSm,
    paddingVertical: 28,
  },
  failure: {
    borderColor: colors.borderSoft,
    borderWidth: 1,
    paddingHorizontal: spacing.mdLg,
    paddingVertical: spacing.md,
  },
  intro: { ...surfaces.card, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  pressed: { opacity: 0.85 },
  problem: {
    ...surfaces.card,
    alignItems: "flex-start",
    flexDirection: "row",
    gap: spacing.smLg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  screen: { paddingHorizontal: spacing.lg },
  uploading: { ...surfaces.card, overflow: "hidden" },
});
