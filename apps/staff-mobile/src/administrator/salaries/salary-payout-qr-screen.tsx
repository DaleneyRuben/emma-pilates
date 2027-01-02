import {
  getGetStaffMemberPayoutQrQueryKey,
  reportStaffMemberPayoutQrProblem,
  useGetStaffMemberPayoutQr,
} from "@pilates/api-contracts";
import {
  BrandToast,
  colors,
  ConfirmationSheet,
  FootScrollView,
  FormField,
  LoadingState,
  NoticeRow,
  OutlinedButton,
  QueryFailure,
  radii,
  Screen,
  ScreenHeader,
  spacing,
  surfaces,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ActivityIndicator, Image, StyleSheet, View } from "react-native";

import { usePayoutQrImage } from "../../profile/payout-qr/use-payout-qr-image";
import { useStaffFetcher } from "../../staff-fetcher";
import { bodyScroll, SoftNote } from "../../ui/card-pieces";
import { firstName } from "./salary-format";
import { useSalaryQrShare } from "./salary-qr-share";
import { staffPayQueryKey } from "./use-staff-pay";
import { usePreviousScreenLabel } from "../../ui/previous-screen-label";
import { ReviewColumn, useColumnWidth } from "../../ui/review-column";

export type SalaryPayoutQrParams = { staffMemberId: string; name: string };

const box = 236;
const failed = "No pudimos avisar el problema. Inténtalo de nuevo.";

/**
 * E-D36: «QR de cobro · Ver» opens her QR large, with «Guardar en fotos» and
 * «Compartir» under it to pay from the bank's app, and «Avisar un problema».
 * Reporting hides the QR until she uploads a new one (FIX-072, E-D36c).
 */
export function SalaryPayoutQrScreen({ route }: { route: { params: SalaryPayoutQrParams } }) {
  const { name, staffMemberId } = route.params;
  const navigation = useNavigation();
  const columnWidth = useColumnWidth();
  const backLabel = usePreviousScreenLabel();
  const fetcher = useStaffFetcher();
  const queryClient = useQueryClient();
  const result = useGetStaffMemberPayoutQr(staffMemberId, {
    fetcher,
    query: { refetchOnMount: "always" },
  });
  const qr = result.data?.status === 200 ? result.data.data.payoutQr : null;
  const image = usePayoutQrImage(qr?.imageUrl ?? null, "readable");
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const keep = useSalaryQrShare(image.data?.uri ?? null, staffMemberId, `QR de cobro de ${name}`);
  const ratio = image.data?.aspectRatio ?? 1;
  const size =
    ratio >= 1 ? { width: box, height: box / ratio } : { width: box * ratio, height: box };

  const report = async () => {
    setBusy(true);
    setFailure(null);
    try {
      const trimmed = reason.trim();
      const response = await reportStaffMemberPayoutQrProblem(
        staffMemberId,
        trimmed === "" ? {} : { reason: trimmed },
        undefined,
        fetcher,
      );
      if (response.status !== 200 && response.status !== 201) throw new Error("not_reported");
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: getGetStaffMemberPayoutQrQueryKey(staffMemberId),
        }),
        queryClient.invalidateQueries({ queryKey: staffPayQueryKey() }),
      ]);
      // E-D36c: the note in place of the QR says it; no toast.
      setAsking(false);
    } catch {
      setFailure(failed);
    } finally {
      setBusy(false);
    }
  };

  const header = (
    <ScreenHeader
      backLabel={backLabel}
      eyebrow="QR de cobro"
      eyebrowBare
      onBack={() => navigation.goBack()}
      tabletWidth={columnWidth}
      title={name}
    />
  );
  if (result.isPending) {
    return (
      <Screen style={styles.screen}>
        {header}
        <LoadingState label="Cargando el QR" />
      </Screen>
    );
  }
  if (result.isError || result.data.status !== 200) {
    return (
      <Screen style={styles.screen}>
        {header}
        <QueryFailure label="No pudimos cargar el QR." onRetry={() => void result.refetch()} />
      </Screen>
    );
  }

  const problem = qr?.problem ?? null;
  return (
    <Screen style={styles.screen}>
      {header}
      <ReviewColumn>
        <FootScrollView contentContainerStyle={bodyScroll.content} style={bodyScroll.scroll}>
          {qr === null ? (
            <SoftNote message={`${firstName(name)} todavía no subió su QR de cobro.`} />
          ) : problem !== null ? (
            <SoftNote
              message={
                problem.reason == null || problem.reason === ""
                  ? "Avisaste que tiene un problema."
                  : `Avisaste que tiene un problema: «${problem.reason}»`
              }
            />
          ) : image.data === undefined && image.isError ? (
            <View style={styles.card} testID="salary-qr-block">
              <View style={styles.failure} testID="salary-qr-failure">
                <QueryFailure
                  label="No pudimos cargar el QR."
                  onRetry={() => void image.refetch()}
                  variant="inCard"
                />
              </View>
            </View>
          ) : (
            <View style={styles.card} testID="salary-qr-block">
              <View style={styles.qrBox}>
                {image.data === undefined ? (
                  <View style={[styles.placeholder, { width: box, height: box }]}>
                    <ActivityIndicator color={colors.primary} />
                  </View>
                ) : (
                  <Image
                    accessibilityLabel={`QR de cobro de ${name}`}
                    resizeMode="contain"
                    source={{ uri: image.data.uri }}
                    style={size}
                  />
                )}
              </View>
              {keep.saved ? (
                <BrandToast
                  brief
                  inline
                  style={styles.saved}
                  testID="salary-qr-saved"
                  title="Guardado en Fotos"
                />
              ) : null}
              {keep.failure === null ? null : <NoticeRow danger message={keep.failure} />}
              <View style={styles.actions}>
                <View style={styles.action}>
                  <OutlinedButton
                    disabled={image.data === undefined}
                    icon="download"
                    label="Guardar en fotos"
                    onPress={keep.save}
                    size="medium"
                    testID="salary-qr-save"
                    tight
                  />
                </View>
                <View style={styles.action}>
                  <OutlinedButton
                    disabled={image.data === undefined}
                    icon="share"
                    label="Compartir"
                    onPress={keep.share}
                    size="medium"
                    testID="salary-qr-share"
                    tight
                  />
                </View>
              </View>
            </View>
          )}
          {/* Redesign (rule 27): the actions end the content, no footer panel. */}
          {qr === null || problem !== null ? null : (
            <View style={bodyScroll.end}>
              <OutlinedButton
                label="Avisar un problema"
                onPress={() => setAsking(true)}
                testID="salary-qr-problem"
              />
            </View>
          )}
        </FootScrollView>
      </ReviewColumn>
      <ConfirmationSheet
        busy={busy}
        confirmLabel={`Avisar a ${firstName(name)}`}
        confirmTestID="salary-qr-problem-confirm"
        onConfirm={() => void report()}
        onDismiss={() => {
          setAsking(false);
          setFailure(null);
          setReason("");
        }}
        title="¿Qué problema tiene?"
        tone="primary"
        visible={asking}
      >
        <FormField
          error={failure ?? undefined}
          label="Problema"
          maxLength={140}
          onChangeText={setReason}
          optional
          returnKeyType="done"
          testID="salary-qr-problem-reason"
          value={reason}
        />
      </ConfirmationSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  // The full strip of the other notices, in a card that centres its parts (CRU-023).
  saved: { alignSelf: "stretch" },
  action: { flex: 1 },
  actions: { alignSelf: "stretch", flexDirection: "row", gap: spacing.sm },
  // E-D36: the QR and its two buttons, with no lines (344u).
  card: {
    ...surfaces.controls,
    alignItems: "center",
    gap: spacing.md,
  },
  // «Reintentar» as wide as «Avisar un problema» under it.
  failure: { alignSelf: "stretch" },
  placeholder: { alignItems: "center", justifyContent: "center" },
  // FIX-072: the QR on white with a 1 pt 200 ring, so it scans.
  qrBox: {
    backgroundColor: colors.white,
    borderColor: colors.borderSoft,
    borderRadius: radii.inset,
    borderWidth: 1,
    padding: spacing.md,
  },
  screen: { paddingHorizontal: spacing.lg },
});
