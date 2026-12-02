import {
  getGetCurrentClientProfileQueryKey,
  getGetCurrentClientSubscriptionQueryKey,
  getGetUnreadNotificationCountQueryKey,
  useGetCurrentClientProfile,
  useGetCurrentClientSubscription,
  useGetUnreadNotificationCount,
} from "@pilates/api-contracts";
import {
  appVersionLabel,
  BiometricSwitchRow,
  BrandToast,
  colors,
  Glyph,
  LoadingState,
  LogoutCard,
  LogoutConfirmationSheet,
  openPublicPage,
  OutlinedButton,
  PlanRingCard,
  ProfileFooter,
  QueryFailure,
  Screen,
  radii,
  ScreenHeader,
  SectionTitle,
  spacing,
  TabletColumns,
  Text,
  useMobileIdentity,
  useRefetchOnFocus,
  useStickyNotice,
  useWideScreen,
  phoneWithFlag,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import { useClientFetcher } from "../client-fetcher";
import { formatCivilDate } from "../home/home-format";
import { planClasses } from "../home/plan-classes";
import { ClientAvatar } from "./client-avatar";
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
      | "MyInvoices",
  ) => void;
  setParams: (params: ProfileParams) => void;
};

/** What a task that returns to Perfil carries back: «Contraseña actualizada». */
export type ProfileParams = { passwordChanged?: true };

export function ProfileScreen({ route }: { route: { params?: ProfileParams } }) {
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
  useRefetchOnFocus([
    getGetCurrentClientProfileQueryKey(),
    getGetCurrentClientSubscriptionQueryKey(),
    getGetUnreadNotificationCountQueryKey(),
  ]);
  const photoUri = useClientPhoto(
    profile.data?.status === 200 ? (profile.data.data.photo?.imageAssetId ?? null) : null,
  );

  // C18: the tab's root, so the band has no way back.
  const header = <ScreenHeader title="Perfil" />;

  if (profile.isPending) {
    return (
      <Screen style={styles.screen}>
        {header}
        <LoadingState label="Cargando perfil" />
      </Screen>
    );
  }

  if (profile.isError || profile.data.status !== 200) {
    return (
      <Screen style={styles.screen}>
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
    <Screen decoration="plank" style={styles.screen}>
      {header}
      <ScrollView contentContainerStyle={styles.content}>
        {/* 18T: on a tablet the identity, «Cerrar sesión» and the footer sit
            in a 300 pt column beside the lists. */}
        <TabletColumns
          left={
            <>
              {/* Redesign C18: the identity stands on the ground, then «Editar». */}
              <View
                style={[styles.identity, wide && styles.identityStacked]}
                testID="profile-identity"
              >
                <View style={styles.avatarRing}>
                  <ClientAvatar name={client.name} photoUri={photoUri} size={68} />
                </View>
                <View style={[styles.identityBody, wide && styles.identityBodyStacked]}>
                  <Text variant="titulo-bloque">{client.name}</Text>
                  <Text variant="secundario">{client.email}</Text>
                  {client.phone ? (
                    <Text variant="secundario">{phoneWithFlag(client.phone)}</Text>
                  ) : null}
                </View>
              </View>
              <Pressable
                accessibilityLabel="Editar"
                accessibilityRole="button"
                onPress={() => navigation.navigate("EditProfile")}
                style={({ pressed }) => [
                  styles.edit,
                  wide && styles.editStacked,
                  pressed && styles.pressed,
                ]}
                testID="profile-edit"
              >
                <Glyph color={colors.text} name="pen" size={16} strokeWidth={1.7} />
                <Text variant="boton-chico">Editar</Text>
              </Pressable>
              {ringPlan === undefined ? (
                <ProfileRowCard>
                  <ProfileRow
                    icon="card"
                    label="Plan actual"
                    onPress={() => navigation.navigate("Subscription")}
                  />
                </ProfileRowCard>
              ) : (
                <PlanRingCard
                  accessibilityLabel={`Plan actual, ${ringPlan.planName}${status === null || status === "active" || status === "none" ? "" : `, ${planPill[status]}`}`}
                  eyebrow="Plan actual"
                  left={planClasses(ringPlan).left}
                  lines={[
                    `${status === "expired" ? "Venció el" : "Vence el"} ${formatCivilDate(ringPlan.endsOn)}`,
                  ]}
                  name={ringPlan.planName}
                  of={ringPlan.originalClassAllowance + (ringPlan.extraClasses ?? 0)}
                  onPress={() => navigation.navigate("Subscription")}
                  state={
                    status === "expiring_soon" || status === "expired"
                      ? planPill[status]
                      : undefined
                  }
                  stateTone="outline"
                  testID="profile-plan"
                />
              )}
              {wide ? (
                <>
                  <OutlinedButton
                    label="Cerrar sesión"
                    onPress={() => setConfirmingLogout(true)}
                    testID="profile-logout"
                  />
                  {/* 18T: the column's own gap is 16 pt. */}
                  {footer(spacing.lg)}
                </>
              ) : null}
            </>
          }
          leftWidth={300}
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
                    icon="personAdd"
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
      </ScrollView>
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
  active: "Activo",
  expiring_soon: "Por vencer",
  expired: "Plan vencido",
} as const;

const styles = StyleSheet.create({
  content: { gap: spacing.md, paddingBottom: spacing.xxl },
  // 18T: the identity's white ring keeps the dark disc apart from the ground.
  avatarRing: { borderColor: colors.card, borderRadius: 38, borderWidth: 4 },
  edit: {
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: colors.card,
    borderColor: colors.borderStrong,
    borderRadius: radii.pill,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.smd,
    minHeight: 44,
    paddingHorizontal: spacing.mdLg,
  },
  editStacked: { alignSelf: "center" },
  identity: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.mdLg,
    marginTop: spacing.xs,
  },
  identityBody: { flex: 1, gap: spacing.xxs, minWidth: 0 },
  identityBodyStacked: { alignItems: "center", flex: 0 },
  identityStacked: { flexDirection: "column" },
  pressed: { opacity: 0.7 },
  screen: { gap: spacing.md },
});
