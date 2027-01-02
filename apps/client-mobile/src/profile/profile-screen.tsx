import {
  getGetCurrentClientProfileQueryKey,
  getGetCurrentClientSubscriptionQueryKey,
  getGetUnreadNotificationCountQueryKey,
  useGetCurrentClientProfile,
  useGetCurrentClientSubscription,
  useGetUnreadNotificationCount,
} from "@pilates/api-contracts";
import {
  boliviaCivilDate,
  appVersionLabel,
  BiometricSwitchRow,
  BrandToast,
  LogoutCard,
  LogoutConfirmationSheet,
  openPublicPage,
  OutlinedButton,
  PlanRingCard,
  planToStart,
  ProfileFooter,
  QueryFailure,
  Screen,
  ScreenHeader,
  SectionTitle,
  spacing,
  TabletColumns,
  useMobileIdentity,
  useLoadFailed,
  useRefetchOnFocus,
  useStickyNotice,
  useWideScreen,
  FootScrollView,
} from "@pilates/mobile-core";

import { useTitleGap } from "../ui/title-gap";
import { useNavigation } from "@react-navigation/native";
import { useState } from "react";
import { Animated, StyleSheet, View } from "react-native";

import { useClientFetcher } from "../client-fetcher";
import { useRetryCachedHome } from "../home/retry-cached-home";
import { approvedFreeze, isFrozen } from "../booking/frozen-day";
import { formatCivilDate } from "../home/home-format";
import { planCount } from "../home/plan-classes";
import { planToStartLabel, startsOnLine } from "../home/plan-to-start-card";
import { endsSoon } from "../subscription/mi-plan-case";
import { heldPlanLabel, pausedPlanLabel } from "../subscription/pause-copy";
import { ProfileIdentity } from "./profile-identity";
import { ProfileLoading } from "./profile-loading";
import { ProfileRow, ProfileRowCard } from "./profile-rows";
import { useClientPhoto } from "./use-client-photo";

type ProfileNavigation = {
  navigate: (
    screen:
      | "EditProfile"
      | "Subscription"
      | "Notifications"
      | "ChangePassword"
      | "Feedback"
      | "CloseAccount"
      | "Referrals"
      | "EvaluationAvailability"
      | "MyInvoices"
      | "Studio",
  ) => void;
  setParams: (params: ProfileParams) => void;
};

/** What a task that returns to Perfil carries back: «Contraseña actualizada». */
export type ProfileParams = { passwordChanged?: true };

export function ProfileScreen({ route }: { route: { params?: ProfileParams } }) {
  const titleGap = useTitleGap();
  const navigation = useNavigation<ProfileNavigation>();
  const dismissPasswordChanged = () => navigation.setParams({ passwordChanged: undefined });
  const passwordChanged = useStickyNotice(route.params?.passwordChanged, dismissPasswordChanged);
  const identity = useMobileIdentity();
  const fetcher = useClientFetcher();
  const [confirmingLogout, setConfirmingLogout] = useState(false);
  const wide = useWideScreen();
  const queryOptions = { fetcher, query: { refetchOnMount: "always" } } as const;
  const profile = useGetCurrentClientProfile(queryOptions);
  const subscription = useGetCurrentClientSubscription(queryOptions);
  const unread = useGetUnreadNotificationCount(queryOptions);
  const queryKeys = [
    getGetCurrentClientProfileQueryKey(),
    getGetCurrentClientSubscriptionQueryKey(),
    getGetUnreadNotificationCountQueryKey(),
  ];
  useRefetchOnFocus(queryKeys);
  const [scrollY] = useState(() => new Animated.Value(0));
  // ADR-0035: with no answer from the server, what was saved stays; without
  // the error's «Reintentar» it asks again until the server answers.
  const loadFailed = useLoadFailed(profile);
  useRetryCachedHome(profile.isError && !loadFailed, queryKeys);
  const photoUri = useClientPhoto(
    profile.data?.status === 200 ? (profile.data.data.photo?.imageAssetId ?? null) : null,
  );

  // C18: the tab's root, so the band has no way back; C18a and C18a2 keep
  // the plank while it loads or fails (follow-up 317).
  const header = <ScreenHeader title="Perfil" />;

  if (profile.isPending && !loadFailed) {
    return (
      <Screen decoration="plank" style={titleGap}>
        {header}
        <ProfileLoading />
      </Screen>
    );
  }

  if (loadFailed || profile.data?.status !== 200) {
    return (
      <Screen decoration="plank" style={titleGap}>
        {header}
        <QueryFailure label="No pudimos cargar tu perfil." onRetry={() => void profile.refetch()} />
      </Screen>
    );
  }

  const client = profile.data.data;
  const status = subscription.data?.status === 200 ? subscription.data.data.status : null;
  const unreadCount = unread.data?.status === 200 ? unread.data.data.unread : undefined;
  const plan =
    subscription.data?.status === 200 && status !== "none"
      ? (subscription.data.data.subscription ?? undefined)
      : undefined;
  // Walkthrough n.º 56: a Guest Pass is never drawn as a plan with its classes
  // left, so Perfil keeps the plain «Plan actual» row for it.
  const ringPlan = plan?.guestPass === undefined ? plan : undefined;
  // Follow-up 331: a Plan on hold says «Pago por regularizar», never «Activo»; a voided
  // sale says «Anulada», with the same soft label as Mi plan.
  const view = subscription.data?.status === 200 ? subscription.data.data : undefined;
  const held = status !== "expired" && view?.pause != null;
  const today = boliviaCivilDate(new Date());
  // Follow-up 347, rule 46: a running pause takes the place of «Por vencer», as on Mi plan.
  // Follow-up 361: «Por vencer» from five days before the end, as on Mi plan.
  const ending = ringPlan !== undefined && status !== "expired" && endsSoon(ringPlan.endsOn, today);
  const paused = ending && isFrozen(today, approvedFreeze(view, today));
  const voidedOn = status === "expired" ? (view?.voidedOn ?? undefined) : undefined;
  // Board I1-perfil: a paid Plan whose first day is still ahead.
  const ahead = planToStart(view);
  const planEyebrow = ahead === null ? "Plan actual" : "Próximo plan";
  const planState = held
    ? heldPlanLabel
    : ahead !== null
      ? planToStartLabel
      : paused
        ? pausedPlanLabel
        : voidedOn !== undefined
          ? "Anulada"
          : status === "expired"
            ? planPill.expired
            : ending
              ? planPill.expiring_soon
              : undefined;

  // Follow-up 293 (C18s): two quiet lines straight on the page, the version
  // and the links; «Cerrar mi cuenta» still opens C24.
  const footer = (screenGap: number) => (
    <ProfileFooter
      links={[
        {
          label: "Política de privacidad",
          onPress: () => openPublicPage("privacy"),
          testID: "profile-privacy",
        },
        {
          label: "Cerrar mi cuenta",
          onPress: () => navigation.navigate("CloseAccount"),
          testID: "profile-close-account",
        },
      ]}
      screenGap={screenGap}
      version={appVersionLabel()}
    />
  );

  return (
    // Redesign C18: Perfil carries the plank drawing top right.
    <Screen decoration="plank" scrollY={scrollY} style={titleGap}>
      {header}
      <FootScrollView
        contentContainerStyle={styles.content}
        // CLI-039: the plank goes up with the list.
        onScroll={({ nativeEvent }) => scrollY.setValue(nativeEvent.contentOffset.y)}
        testID="profile-scroll"
      >
        {/* 18T: on a tablet the identity, «Cerrar sesión» and the footer sit
            in a 300 pt column beside the lists. */}
        {/* Audit CH-16 (18T): the columns 24 apart, each a 12 pt stack. */}
        <TabletColumns
          gap={spacing.xl}
          left={
            <>
              {/* Redesign C18, 18T: the identity, then «Editar». */}
              <ProfileIdentity
                client={client}
                onEdit={() => navigation.navigate("EditProfile")}
                photoUri={photoUri}
                wide={wide}
              />
              {ringPlan === undefined ? (
                <ProfileRowCard closed>
                  <ProfileRow
                    icon="card"
                    label="Plan actual"
                    onPress={() => navigation.navigate("Subscription")}
                  />
                </ProfileRowCard>
              ) : (
                <PlanRingCard
                  accessibilityLabel={`${planEyebrow}, ${ringPlan.planName}${planState === undefined ? "" : `, ${planState}`}`}
                  eyebrow={planEyebrow}
                  left={planCount(ringPlan, status).left}
                  lines={[
                    ahead !== null
                      ? startsOnLine(ahead.startsOn)
                      : voidedOn === undefined
                        ? `${status === "expired" ? "Venció el" : "Vence el"} ${formatCivilDate(ringPlan.endsOn)}`
                        : `Compra anulada el ${formatCivilDate(voidedOn)}`,
                  ]}
                  name={ringPlan.planName}
                  of={planCount(ringPlan, status).of}
                  onPress={() => navigation.navigate("Subscription")}
                  state={planState}
                  stateTone="outline"
                  testID="profile-plan"
                />
              )}
              {wide ? (
                <>
                  {/* Audit CH-15 (18T, decision 10): the Destructivo outline. */}
                  <OutlinedButton
                    label="Cerrar sesión"
                    onPress={() => setConfirmingLogout(true)}
                    testID="profile-logout"
                    tone="error"
                  />
                  {/* 18T: the footer follows at the column's own 12 pt gap. */}
                  {footer(spacing.lg)}
                </>
              ) : null}
            </>
          }
          leftWidth={300}
          stackGap={spacing.md}
          right={
            <>
              {/* Follow-up 293 (C18): no group holds a single row. */}
              <View testID="profile-group-plan">
                <SectionTitle>Tu plan</SectionTitle>
                <ProfileRowCard>
                  <ProfileRow
                    icon="leaf"
                    label="Evaluación nutricional"
                    onPress={() => navigation.navigate("EvaluationAvailability")}
                  />
                  <ProfileRow
                    icon="heart"
                    label="Invita a una amiga"
                    onPress={() => navigation.navigate("Referrals")}
                  />
                  <ProfileRow
                    icon="document"
                    label="Facturas"
                    onPress={() => navigation.navigate("MyInvoices")}
                  />
                </ProfileRowCard>
              </View>
              <View testID="profile-group-settings">
                <SectionTitle>Ajustes</SectionTitle>
                <ProfileRowCard>
                  <ProfileRow
                    icon="bell"
                    label="Notificaciones"
                    onPress={() => navigation.navigate("Notifications")}
                    pill
                    pillTone="solid"
                    value={
                      unreadCount === undefined || unreadCount === 0
                        ? undefined
                        : `${unreadCount} sin leer`
                    }
                  />
                  <ProfileRow
                    icon="password"
                    label="Cambiar contraseña"
                    onPress={() => navigation.navigate("ChangePassword")}
                  />
                  {identity.biometrics.available ? <BiometricSwitchRow /> : null}
                </ProfileRowCard>
              </View>
              <View testID="profile-group-help">
                <SectionTitle>Ayuda</SectionTitle>
                <ProfileRowCard>
                  {/* Follow-up 332 (M4): the studio's address, WhatsApp and rules. */}
                  <ProfileRow
                    detail="Cómo llegar, WhatsApp y reglas"
                    icon="store"
                    label="El estudio"
                    onPress={() => navigation.navigate("Studio")}
                  />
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
                </ProfileRowCard>
              </View>
            </>
          }
        />
        {/* Follow-up 292 (C18s): «Cerrar sesión» closes the screen on a card
            of its own; follow-up 293's footer sits under it. */}
        {wide ? null : <LogoutCard onPress={() => setConfirmingLogout(true)} />}
        {wide ? null : footer(spacing.md)}
      </FootScrollView>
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

// C18: the Plan's state as Mi plan names it.
const planPill = {
  expiring_soon: "Por vencer",
  expired: "Plan vencido",
} as const;

const styles = StyleSheet.create({
  content: { gap: spacing.md, paddingBottom: spacing.xxl },
  pressed: { opacity: 0.7 },
});
