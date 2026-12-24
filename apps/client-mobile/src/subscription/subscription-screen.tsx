import {
  getGetCurrentClientSubscriptionQueryKey,
  getListUpcomingBookingsQueryKey,
  useGetCurrentClientSubscription,
  useListPlans,
  useListUpcomingBookings,
} from "@pilates/api-contracts";
import {
  boliviaCivilDate,
  bookingClosedUntil,
  bookingOpensOn,
  bookingWindowDays,
  BrandToast,
  formatBolivianos,
  illustrations,
  MainCard,
  NoticeRow,
  planToStart,
  PrimaryButton,
  QueryFailure,
  Screen,
  ScreenTopBar,
  StateScreen,
  SectionTitle,
  spacing,
  TabletColumn,
  TabletColumns,
  Text,
  usePullToRefresh,
  useRefetchOnFocus,
  useStudioRules,
  FootScrollView,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { seeWhatsComing } from "../presale/coming-soon";
import { useBackLabel } from "../ui/back-label";
import { useClientFetcher } from "../client-fetcher";
import { type BookingListParams, bookingList } from "../booking/booking-list";
import { guestClassAhead, guestClassState } from "../home/guest-class";
import { guestPassCopy } from "../home/guest-pass-copy";
import { bookingOpensLine } from "../home/plan-to-start-card";
import { currentPlan, planRecommendation } from "../plans/plan-catalog";
import { formatCivilDate } from "../home/home-format";
import { FreezeCard, freezeCardState } from "./freeze-card";
import { PauseCard } from "./pause-card";
import { ActionRow, ActionRows, NoticeList, type PlanNotice } from "./subscription-actions";
import { SubscriptionLoading } from "./subscription-loading";
import { DetailRows, SubscriptionHero } from "./subscription-parts";

type SubscriptionNavigation = {
  goBack: () => void;
  navigate: {
    (screen: "Booking", params: BookingListParams): void;
    (screen: "FreezePlan" | "Plans" | "RegularizePayment"): void;
  };
};

/**
 * C12 Mi plan (344s): the plan card is the main card; a block with a
 * full-width button has no lines and no side padding; notices, details and
 * freezing are rows between lines, flush with them.
 * Reservar lives on the tab bar.
 */
export function SubscriptionScreen() {
  const navigation = useNavigation<SubscriptionNavigation>();
  const fetcher = useClientFetcher();
  const view = useGetCurrentClientSubscription({
    fetcher,
    query: { refetchOnMount: "always" },
  });
  const loaded = view.data?.status === 200 ? view.data.data : undefined;
  // Only her bookings say whether a guest still holds her free class.
  const bookings = useListUpcomingBookings({
    fetcher,
    query: {
      enabled: loaded !== undefined && guestClassAhead(loaded, new Date()),
      refetchOnMount: "always",
    },
  });
  const guestClass =
    loaded === undefined
      ? "settled"
      : guestClassState(loaded, bookings, new Date(), view.dataUpdatedAt);
  const queryKeys = [getGetCurrentClientSubscriptionQueryKey(), getListUpcomingBookingsQueryKey()];
  useRefetchOnFocus(queryKeys);
  const refreshControl = usePullToRefresh(queryKeys);
  const studioRules = useStudioRules(fetcher);
  // C12u: the Plan's recommendation comes from the catalog, matched by name.
  const plans = useListPlans({ fetcher });
  const [withdrawnToast, setWithdrawnToast] = useState(false);
  // E14: the reason a withdrawal did not go through, kept after the card goes away.
  const [freezeNotice, setFreezeNotice] = useState<string | null>(null);

  const backLabel = useBackLabel();
  const withoutPlan = view.data?.status === 200 && view.data.data.status === "none";
  const header = (
    <ScreenTopBar
      backLabel={backLabel}
      fullBleed
      onBack={() => navigation.goBack()}
      // 12Tv: with its one column, the header too.
      tabletWidth={studioRules?.plansFromPriceCentavos === null && withoutPlan ? 720 : undefined}
      title="Mi plan"
    />
  );

  if (view.isPending || guestClass === "loading") {
    return (
      <Screen style={styles.screen}>
        {header}
        <SubscriptionLoading />
      </Screen>
    );
  }

  if (view.isError || view.data.status !== 200) {
    return (
      <Screen style={styles.screen}>
        {header}
        <QueryFailure label="No pudimos cargar tu plan." onRetry={() => void view.refetch()} />
      </Screen>
    );
  }

  const data = view.data.data;
  const { status, subscription, nextSubscription, founderRenewalDeadline, freeze } = data;

  if (status === "none" || subscription === null || subscription === undefined) {
    return (
      <Screen style={styles.screen}>
        {header}
        {/* C12a/12Ta (344s): on the ground, its button as wide as the cards. */}
        {/* Follow-up 338b (C12v, 12Tv): no Plan is visible yet. */}
        {studioRules?.plansFromPriceCentavos === null ? (
          <TabletColumn width={720}>
            <StateScreen
              flush
              illustration={illustrations.side}
              layout="ground"
              outlinedAction={{
                label: seeWhatsComing,
                onPress: () => navigation.navigate("Plans"),
              }}
              testID="subscription-none"
              title="Los planes llegan muy pronto."
            />
          </TabletColumn>
        ) : (
          <StateScreen
            flush
            icon="card"
            illustration={illustrations.side}
            layout="ground"
            primaryAction={{
              label: "Comprar un plan",
              onPress: () => navigation.navigate("Plans"),
            }}
            testID="subscription-none"
            title="Aún no tienes un plan."
          />
        )}
      </Screen>
    );
  }

  const expired = status === "expired";
  // Follow-up 331: an observed payment holds the Plan (C3); a voided sale ended it (C8).
  const pause = expired ? undefined : data.pause;
  const voidedOn = expired ? data.voidedOn : undefined;
  // Walkthrough n.º 56 and 60: a Guest Pass is one free class, never renewed.
  const guestPass = guestPassCopy(data, guestClass === "booked");
  const today = boliviaCivilDate(new Date());
  // Owner, 2026-12-23 (boards I1-plan): paid, with its first day still ahead.
  const ahead = planToStart(data);
  const opensOn =
    bookingClosedUntil(studioRules) !== null
      ? null
      : ahead === null
        ? today
        : bookingOpensOn(ahead.startsOn, bookingWindowDays(studioRules));
  const recommendation = planRecommendation(
    currentPlan(data, plans.data?.status === 200 ? plans.data.data : []) ?? undefined,
  );
  // Round 2 (one fact once): the end and the next plan are said on the card
  // and in the notice, so Detalles keeps the end only when no card says it
  // (a used guest class, C12k2).
  const details: [string, string][] =
    ahead !== null
      ? [
          ["Empieza", formatCivilDate(ahead.startsOn)],
          ["Vence", formatCivilDate(ahead.endsOn)],
        ]
      : [
          ...(recommendation === null ? [] : [["Recomendado", recommendation] as [string, string]]),
          ["Empezó", formatCivilDate(subscription.startsOn)],
        ];
  if (guestPass !== null && guestPass.next !== "book")
    details.push(["Vence", formatCivilDate(subscription.endsOn)]);

  // FIX-082 (Mi plan option A): the discount sits under «Renovar mi plan».
  const notices: PlanNotice[] = [];
  if (nextSubscription && ahead === null) {
    notices.push({
      icon: "calendar",
      text: `Tu próximo plan empieza el ${formatCivilDate(nextSubscription.startsOn)}.`,
      note: `${nextSubscription.planName} · ya está pagado.`,
    });
  }

  const cardState = freeze == null ? null : freezeCardState(freeze, today);
  const canFreeze = !expired && pause === undefined && data.canRequestFreeze === true;
  const canRenew =
    !expired && pause === undefined && guestPass === null && nextSubscription == null;
  // Walkthrough finding 98: a paid next Plan already kept the discount.
  // Finding 49: say why, never «fundadora».
  // Round 2 C12: the renewal window is said on the plan detail, not here.
  const renewNote =
    founderRenewalDeadline != null
      ? `Renueva antes del ${formatCivilDate(founderRenewalDeadline)} y mantienes tu 15 % de descuento.`
      : null;
  const refused = freeze?.state === "refused";

  return (
    <Screen style={styles.screen}>
      {header}
      <FootScrollView contentContainerStyle={styles.content} refreshControl={refreshControl}>
        {/* 12T: the plan and renewing beside its details and what she can do with it. */}
        <TabletColumns
          stackGap={spacing.md}
          left={
            <>
              {guestPass === null ? (
                <SubscriptionHero
                  held={pause !== undefined}
                  paused={cardState === "running"}
                  startsLater={ahead !== null}
                  status={status}
                  subscription={subscription}
                  voidedOn={voidedOn}
                />
              ) : guestClass === "unread" ? (
                <QueryFailure
                  label="No pudimos cargar tus reservas."
                  onRetry={() => void bookings.refetch()}
                  variant="card"
                />
              ) : (
                <View testID="subscription-guest-pass">
                  {/* Redesign C12g: the guest pass as the main card, the white cobra on the right. */}
                  <MainCard
                    compact
                    emptyFooter
                    eyebrow={guestPass.eyebrow}
                    figure={{ bottom: 4, right: -50, source: illustrations.cobraWhite, width: 170 }}
                    lines={[{ icon: guestPass.icon, text: guestPass.note }]}
                    textWidth={250}
                    title={guestPass.title}
                  />
                </View>
              )}
              {pause === undefined ? null : (
                <PauseCard
                  onRegularize={() => navigation.navigate("RegularizePayment")}
                  pause={pause}
                />
              )}
              {ahead === null || pause !== undefined ? null : (
                <View testID="subscription-to-start">
                  {opensOn !== null && opensOn <= today ? (
                    <PrimaryButton
                      label="Reservar una clase"
                      onPress={() => navigation.navigate("Booking", bookingList())}
                    />
                  ) : (
                    <NoticeRow icon="info" message={bookingOpensLine(opensOn)} />
                  )}
                </View>
              )}
              {canRenew ? (
                // C12 (344s): the button as wide as the plan card, its hint under it.
                <View style={styles.renew} testID="subscription-renew">
                  <PrimaryButton
                    label="Renovar mi plan"
                    onPress={() => navigation.navigate("Plans")}
                  />
                  {renewNote === null ? null : (
                    <Text style={styles.renewNote} variant="secundario">
                      {renewNote}
                    </Text>
                  )}
                </View>
              ) : null}
              {notices.length === 0 ? null : <NoticeList notices={notices} />}
            </>
          }
          right={
            <>
              {freeze == null || cardState === null ? null : (
                <FreezeCard
                  freeze={freeze}
                  onWithdrawn={(withdrawn, notice) => {
                    if (withdrawn) setWithdrawnToast(true);
                    // An older reason never comes back beside the new answer.
                    setFreezeNotice(notice ?? null);
                    void view.refetch();
                  }}
                  planEndsOn={subscription.endsOn}
                  state={cardState}
                />
              )}
              <DetailRows rows={details} title="Detalles" />
              {data.previousPlan === undefined ? null : (
                <DetailRows
                  rows={[
                    [
                      data.previousPlan.planName,
                      `Venció el ${formatCivilDate(data.previousPlan.endsOn)}`,
                    ],
                  ]}
                  title="Último plan"
                />
              )}
              {expired || (guestPass !== null && nextSubscription == null) ? (
                <View>
                  <SectionTitle>Elige tu próximo plan</SectionTitle>
                  <View style={styles.purchase} testID="subscription-purchase">
                    {/* Round 2 C12b/C12b2: the lowest price alone, or no line. */}
                    {studioRules?.plansFromPriceCentavos == null ? null : (
                      <Text variant="cuerpo">
                        {`Paquetes desde ${formatBolivianos(studioRules.plansFromPriceCentavos)}.`}
                      </Text>
                    )}
                    <PrimaryButton
                      label="Comprar un plan"
                      onPress={() => navigation.navigate("Plans")}
                    />
                    {/* Idea 9 (owner, 2026-12-23): it stays after the plan ends. */}
                    {!expired || founderRenewalDeadline == null ? null : (
                      <Text style={styles.renewNote} variant="secundario">
                        {`Tu próximo plan debe empezar el ${formatCivilDate(founderRenewalDeadline)} o antes para mantener tu 15 % de descuento.`}
                      </Text>
                    )}
                  </View>
                </View>
              ) : guestPass === null && canFreeze ? (
                <View>
                  <SectionTitle>Tu plan</SectionTitle>
                  <ActionRows>
                    <ActionRow
                      icon="circlePause"
                      label={refused ? "Volver a pedir una pausa" : "Pausar plan"}
                      note="Hasta 15 días, una vez por plan"
                      onPress={() => navigation.navigate("FreezePlan")}
                    />
                  </ActionRows>
                </View>
              ) : null}
            </>
          }
        />
      </FootScrollView>
      {withdrawnToast ? (
        <BrandToast onClose={() => setWithdrawnToast(false)} title="Retiramos tu solicitud" />
      ) : null}
      {freezeNotice === null || cardState !== null ? null : (
        <BrandToast onClose={() => setFreezeNotice(null)} title={freezeNotice} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.smLg, paddingBottom: spacing.xl },
  noneAction: { alignSelf: "stretch", marginTop: spacing.sm },
  purchase: { gap: spacing.md },
  renew: { gap: spacing.smLg },
  renewNote: { textAlign: "center" },
  screen: { gap: spacing.xs },
});
