import {
  useGetCurrentStaffMemberProfile,
  useGetOwnReferralCode,
  useGetUnreadNotificationCount,
  staffRoleLabel,
} from "@pilates/api-contracts";
import {
  appVersionLabel,
  BiometricSwitchRow,
  BrandToast,
  FootScrollView,
  LoadingState,
  LogoutCard,
  LogoutConfirmationSheet,
  openPublicPage,
  ProfileFooter,
  QueryFailure,
  Screen,
  SectionTitle,
  spacing,
  useMobileIdentity,
  useStickyNotice,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useState } from "react";
import { Animated, StyleSheet, View } from "react-native";

import { useImpersonation } from "../impersonation/impersonation-context";
import { readFailed } from "../query-reads";
import { useStaffFetcher } from "../staff-fetcher";
import { unknownFigure } from "../ui/home-tile";
import { RootHeader } from "../ui/root-header";
import { bodyScroll, RowCard } from "../ui/card-pieces";
import { ReviewColumn } from "../ui/review-column";
import { payPlacement } from "./pay-placement";
import { PayoutQrRow } from "./payout-qr/payout-qr-row";
import { ProfileRow } from "./profile-row";
import { useLastPaymentNote } from "./use-last-payment-note";
import { StaffPhotoSummary } from "./staff-photo-summary";
import { branchesLabel } from "./staff-labels";

type ProfileNavigation = {
  navigate: ((screen: "ReportFault", params: { branchId: string }) => void) &
    ((
      screen:
        | "FaultBranchPicker"
        | "Notifications"
        | "PayTab"
        | "MyPay"
        | "ChangePassword"
        | "Feedback"
        | "Comments"
        | "ReferralCode"
        | "ViewAs"
        | "PayoutQr",
    ) => void);
  setParams: (params: StaffProfileParams) => void;
};

/** What a task that returns to Perfil carries back: «Contraseña actualizada». */
export type StaffProfileParams = { passwordChanged?: true };

/** S23 Perfil, the last tab of every role (follow-up 225 §8). */
export function StaffProfileScreen({ route }: { route: { params?: StaffProfileParams } }) {
  const navigation = useNavigation<ProfileNavigation>();
  const dismissPasswordChanged = () => navigation.setParams({ passwordChanged: undefined });
  const passwordChanged = useStickyNotice(route.params?.passwordChanged, dismissPasswordChanged);
  const identity = useMobileIdentity();
  const { exit, impersonation } = useImpersonation();
  // Walkthrough finding 115: her photo, password, comments, and session stay
  // hers (ADR-0100), so an Administrator seeing the app as her is not offered
  // them, and leaves from here as from the banner.
  const viewingAs = impersonation?.staffMemberName.split(" ")[0] ?? null;
  const fetcher = useStaffFetcher();
  const [confirmingLogout, setConfirmingLogout] = useState(false);
  const [scrollY] = useState(() => new Animated.Value(0));
  const profile = useGetCurrentStaffMemberProfile({
    fetcher,
    query: { refetchOnMount: "always" },
  });
  const unread = useGetUnreadNotificationCount({
    fetcher,
    query: { refetchOnMount: "always" },
  });
  const trainer = identity.session?.role === "trainer";
  const pay = payPlacement(identity.session?.role);
  const lastPayment = useLastPaymentNote(pay === "profile");
  // BKM-017: only a Trainer has a code of her own (follow-up 229).
  const ownCode = useGetOwnReferralCode({
    fetcher,
    query: { enabled: trainer, refetchOnMount: "always" },
  });
  const referralCode = ownCode.data?.status === 200 ? ownCode.data.data.referralCode : null;
  const unreadCount = unread.data?.status === 200 ? unread.data.data.unread : 0;
  // Follow-up 317: Perfil is a tab root with the plank in every state, as C18.
  const header = <RootHeader tabletWidth={560} title="Perfil" />;

  if (profile.isPending) {
    return (
      <Screen decoration="plank" style={styles.screen}>
        {header}
        <LoadingState label="Cargando perfil" />
      </Screen>
    );
  }
  if (profile.isError || profile.data.status !== 200) {
    return (
      <Screen decoration="plank" style={styles.screen}>
        {header}
        <QueryFailure label="No pudimos cargar tu perfil." onRetry={() => void profile.refetch()} />
      </Screen>
    );
  }

  const member = profile.data.data;
  const administrator = identity.session?.role === "administrator";
  const reportsFaults =
    identity.session?.role === "trainer" || identity.session?.role === "assistant";
  // Follow-up 293 (E-F01–E-F05, E-F29–E-F32): her Role and Branches are
  // facts, so they sit under her name instead of in a group of their own.
  const branches = branchesLabel(member);
  const role = staffRoleLabel(member.role, member.gender);
  const roleLine = branches === "" ? role : `${role} · ${branches}`;

  return (
    <Screen decoration="plank" scrollY={scrollY} style={styles.screen}>
      {header}
      <ReviewColumn>
        <FootScrollView
          contentContainerStyle={bodyScroll.content}
          // CLI-039: the plank goes up with the list.
          onScroll={({ nativeEvent }) => scrollY.setValue(nativeEvent.contentOffset.y)}
          style={bodyScroll.scroll}
          testID="staff-profile-scroll"
        >
          {/* E-F01, E-D26: her identity alone, no note under it. */}
          <StaffPhotoSummary editable={viewingAs === null} member={member} roleLine={roleLine} />
          {/* Follow-up 293: no group holds a single row. Her work group first:
            the Administrator's «Administración», everyone else's «Tus pagos». */}
          {administrator ? (
            <View testID="profile-group-admin">
              <SectionTitle gap={spacing.sm}>Administración</SectionTitle>
              <RowCard>
                <ProfileRow
                  icon="eye"
                  label="Ver la app como…"
                  onPress={() => navigation.navigate("ViewAs")}
                />
                {/* Walkthrough n.º 11 (E-F18): the comments, read from the phone. */}
                <ProfileRow
                  icon="message"
                  label="Comentarios de clientas"
                  onPress={() => navigation.navigate("Comments")}
                />
                {/* FIX-072: every role keeps the QR she is paid by. */}
                <PayoutQrRow onPress={() => navigation.navigate("PayoutQr")} />
              </RowCard>
            </View>
          ) : (
            <View testID="profile-group-pay">
              <SectionTitle gap={spacing.sm}>Tus pagos</SectionTitle>
              <RowCard>
                {/* E8 (ADR-0111): everyone who is paid reaches her pay from
                  here: her tab, or for the Assistant the screen itself. */}
                {pay === "none" ? null : (
                  <ProfileRow
                    // Boards E-F29, E-F01, E-F03 (audit E17, E18): the bill, the QR and the gift.
                    icon="money"
                    label="Historial de pagos"
                    onPress={() => navigation.navigate(pay === "tab" ? "PayTab" : "MyPay")}
                    testID="profile-my-pay"
                    value={lastPayment}
                  />
                )}
                <PayoutQrRow onPress={() => navigation.navigate("PayoutQr")} />
                {/* A code that did not load keeps its row: its screen says so and tries again. */}
                {trainer && (referralCode !== null || readFailed(ownCode)) ? (
                  <ProfileRow
                    icon="gift"
                    label="Tu código de referido"
                    onPress={() => navigation.navigate("ReferralCode")}
                    value={referralCode ?? undefined}
                  />
                ) : null}
              </RowCard>
            </View>
          )}
          <View testID="profile-group-settings">
            <SectionTitle gap={spacing.sm}>Ajustes</SectionTitle>
            <RowCard>
              <ProfileRow
                badge={readFailed(unread) ? 0 : unreadCount}
                value={readFailed(unread) ? unknownFigure : undefined}
                icon="bell"
                label="Notificaciones"
                onPress={() => navigation.navigate("Notifications")}
              />
              {/* One child per row: RowCard draws a hairline between its children. */}
              {viewingAs === null ? (
                <ProfileRow
                  icon="password"
                  label="Cambiar contraseña"
                  onPress={() => navigation.navigate("ChangePassword")}
                />
              ) : (
                <ProfileRow
                  icon="logout"
                  label={`Dejar de ver como ${viewingAs}`}
                  onPress={exit}
                  testID="profile-stop-viewing"
                />
              )}
              {viewingAs === null && identity.biometrics.available ? <BiometricSwitchRow /> : null}
            </RowCard>
          </View>
          {/* The Administrator owns the studio, so she has no «Ayuda». While she
            sees the app as someone, the feedback is that person's, and
            «Preguntas frecuentes» alone would be a single row (E-D26). */}
          {administrator || viewingAs !== null ? null : (
            <View testID="profile-group-help">
              <SectionTitle gap={spacing.sm}>Ayuda</SectionTitle>
              <RowCard>
                {reportsFaults ? (
                  // E-F01a, E-F02 (E-I17): first in Ayuda for the Trainer and the
                  // Assistant; one Branch goes straight to the form.
                  <ProfileRow
                    icon="tool"
                    label="Reportar una falla"
                    onPress={() => {
                      const [only, ...others] = member.branches;
                      if (only !== undefined && others.length === 0) {
                        navigation.navigate("ReportFault", { branchId: only.id });
                      } else navigation.navigate("FaultBranchPicker");
                    }}
                  />
                ) : null}
                <ProfileRow
                  icon="message"
                  label="Envíanos tu opinión"
                  onPress={() => navigation.navigate("Feedback")}
                />
                <ProfileRow
                  icon="mail"
                  label="Preguntas frecuentes"
                  onPress={() => openPublicPage("support")}
                />
              </RowCard>
            </View>
          )}
          {/* Follow-up 292 (E-F23, E-F28): «Cerrar sesión» on a card of its own.
            Her session is hers, so an Administrator seeing the app as her
            leaves from «Ajustes» instead. */}
          {viewingAs === null ? (
            <LogoutCard
              onPress={() => setConfirmingLogout(true)}
              // E-F01a.
              room={spacing.xlSm}
              screenGap={bodyScroll.content.gap}
            />
          ) : null}
          {/* Follow-up 293 (E-F24): the footer, 16 pt under «Cerrar sesión», or
            28 pt under «Ajustes» while seeing the app as someone (E-D26). */}
          <ProfileFooter
            links={[
              {
                label: "Política de privacidad",
                onPress: () => openPublicPage("privacy"),
                testID: "profile-privacy",
              },
            ]}
            screenGap={
              viewingAs === null ? bodyScroll.content.gap : bodyScroll.content.gap - spacing.md
            }
            version={appVersionLabel()}
          />
        </FootScrollView>
      </ReviewColumn>
      {passwordChanged === null ? null : (
        <BrandToast onClose={dismissPasswordChanged} title="Contraseña actualizada" />
      )}
      <LogoutConfirmationSheet
        logout={identity.logout}
        onDismiss={() => setConfirmingLogout(false)}
        visible={confirmingLogout}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Walkthrough n.º 8: the band, titles and cards on one 16 pt edge.
  screen: { paddingHorizontal: spacing.lg },
});
