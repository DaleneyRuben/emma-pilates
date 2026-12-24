import {
  type ClientSubscriptionDto,
  createPurchaseIntent,
  getCurrentPurchaseIntent,
  getListPlansQueryKey,
  useGetCurrentClientSubscription,
  useGetPlan,
  useListBranches,
} from "@pilates/api-contracts";
import {
  addCivilDays,
  boliviaCivilDate,
  discountDeadline,
  FootScrollView,
  NoticeRow,
  openingAhead,
  priceChangeOf,
  PriceChangedSheet,
  priceForStart,
  PrimaryButton,
  QueryFailure,
  Screen,
  ScreenTopBar,
  spacing,
  StartDateChooser,
  surfaces,
  TabletColumn,
  TabletColumns,
  Text,
  usePriceChange,
  useStudioRules,
  useWideScreen,
  joinedCard,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { randomUUID } from "expo-crypto";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { holdsPaidPlan } from "../booking/booked-subscription";
import { useBackLabel } from "../ui/back-label";
import { useClientFetcher } from "../client-fetcher";
import { formatCivilDate } from "../home/home-format";
import { ChangePlanSheet, useChangePlan } from "../payments/change-plan";
import { rememberOpenPurchase } from "../payments/open-purchase";
import { PlanBreakdown, PlanIncludes } from "./plan-detail-parts";
import { formatBolivianos } from "./plan-format";
import { PlanDetailLoading } from "./plans-loading";
import { RenewalStartChooser } from "./renewal-start-chooser";
import type { PlanDetailParams } from "./plan-detail-params";

type PlanDetailNavigation = {
  goBack: () => void;
  navigate: (screen: "Payment" | "PaymentStatus", params?: { purchaseIntentId: string }) => void;
};

const purchaseErrorCopy: Record<string, string> = {
  subscription_not_expired: "Tu plan actual sigue activo. Podrás comprar uno nuevo cuando venza.",
  plan_not_purchasable: "Este plan no está disponible para compra.",
  start_date_out_of_window: "Esa fecha de inicio no está disponible.",
  future_subscription_exists: "Ya tienes un próximo plan.",
  start_date_before_booked_class: "Elige un inicio después de tu clase reservada.",
};

const bookedClassRule = purchaseErrorCopy.start_date_before_booked_class;

// Walkthrough n.º 58: a plan starts after the guest class she booked, so the
// first day it can start is the day after that class.
const firstStartAfterGuestClass = (
  subscription: ClientSubscriptionDto | undefined,
  today: string,
  now: Date,
): string | null => {
  const classStartsAt = subscription?.subscription?.guestPass?.usedClassStartsAt;
  // Only a class still ahead holds the start back, as on the server.
  if (classStartsAt == null || new Date(classStartsAt).getTime() <= now.getTime()) return null;
  const classDay = boliviaCivilDate(new Date(classStartsAt));
  return classDay < today ? null : addCivilDays(classDay, 1);
};

const problemCode = (data: unknown): string | null =>
  typeof data === "object" && data !== null && "code" in data
    ? String((data as { code: unknown }).code)
    : null;

export function PlanDetailScreen({ route }: { route: { params: PlanDetailParams } }) {
  const navigation = useNavigation<PlanDetailNavigation>();
  const backLabel = useBackLabel();
  const wide = useWideScreen();
  const fetcher = useClientFetcher();
  const queryClient = useQueryClient();
  const studioRules = useStudioRules(fetcher);
  const plan = useGetPlan(route.params.planId, {
    fetcher,
    query: { refetchOnMount: "always" },
  });
  // A renewal while the current Plan still has classes starts after it ends:
  // the API names the day after, and she may pick up to 28 days after the end
  // (FIX-002, booking ADR-0013).
  const subscription = useGetCurrentClientSubscription({
    fetcher,
    query: { refetchOnMount: "always" },
  });
  const branches = useListBranches({ fetcher, query: { staleTime: 60_000 } });
  const activeBranchCount = branches.data?.status === 200 ? branches.data.data.length : undefined;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const today = boliviaCivilDate(new Date());
  const [chosenStart, setChosenStart] = useState(route.params.startsOn);
  const [nextStart, setNextStart] = useState(route.params.startsOn);
  const price = usePriceChange(route.params.priceChange);
  // I2-detalle-otra: another purchase is open; closed, this one goes on.
  const [shown, setShown] = useState(0);
  const openPurchase = useChangePlan();

  // Audit 1.7.0, cause A: unread, a renewal was offered from today.
  const planFailed = subscription.isError && subscription.data === undefined;

  if (plan.isPending || subscription.isLoading) {
    return (
      <Screen style={styles.screen}>
        <ScreenTopBar
          backLabel={backLabel}
          fullBleed
          onBack={() => navigation.goBack()}
          title="Detalle del plan"
        />
        <PlanDetailLoading />
      </Screen>
    );
  }

  if (plan.isError || plan.data.status !== 200 || planFailed) {
    return (
      <Screen style={styles.screen}>
        <ScreenTopBar
          backLabel={backLabel}
          fullBleed
          onBack={() => navigation.goBack()}
          title="Detalle del plan"
        />
        <QueryFailure
          label="No pudimos cargar el plan."
          onRetry={() => {
            void plan.refetch();
            if (planFailed) void subscription.refetch();
          }}
        />
      </Screen>
    );
  }

  const quoted = price.priced(plan.data.data);
  const view = subscription.data?.status === 200 ? subscription.data.data : undefined;
  const renewalStartsOn = view?.renewalStartsOn;
  const firstStart = firstStartAfterGuestClass(view, today, new Date());
  // ADR-0018: before the opening, a first Plan starts on the opening day.
  const opening = openingAhead(today, studioRules?.openingDate ?? null);
  const earliest = opening ?? today;
  const startsOn =
    chosenStart ?? (firstStart !== null && firstStart > earliest ? firstStart : earliest);
  const chosen = renewalStartsOn === undefined ? startsOn : (nextStart ?? renewalStartsOn);
  // Owner, 2026-12-23: the price is the one of the day she chose.
  const detail = priceForStart(quoted, chosen);
  const keepsDiscount = discountDeadline(quoted, renewalStartsOn ?? earliest);
  const chooseDay = (day: string) => {
    if (renewalStartsOn === undefined) setChosenStart(day);
    else setNextStart(day);
    price.dayChanged(quoted);
  };
  const beforeGuestClass = firstStart !== null && startsOn < firstStart;
  // What stands over the total ends in a line, unless it is the danger notice
  // or the discount's loose sentence.
  const gap = wide ? spacing.md : spacing.sm;
  const underLine =
    renewalStartsOn !== undefined ||
    (!beforeGuestClass && (opening !== null || firstStart !== null));

  // A Purchase Intent freezes the amount to transfer: the Plan's full price,
  // since Credit is retired (PAY-005). The amount she saw goes with it, and
  // the API creates nothing when it would charge more.
  const continueToPayment = async (shownCentavos: number) => {
    setError(null);
    setBusy(true);
    const headers = { "idempotency-key": randomUUID() };
    try {
      const created = await createPurchaseIntent(
        {
          planId: detail.id,
          startsOn: chosen,
          expectedAmountCentavos: shownCentavos,
        },
        { headers },
        fetcher,
      );
      const change = priceChangeOf(created.data, shownCentavos);
      if (change !== null) {
        price.ask(change);
        void queryClient.invalidateQueries({ queryKey: getListPlansQueryKey() });
        void plan.refetch();
        return;
      }
      price.settle();
      if (created.status === 201) {
        await rememberOpenPurchase(queryClient, created);
        navigation.navigate("Payment", { purchaseIntentId: created.data.id });
        return;
      }
      const code = problemCode(created.data);
      if (code === "purchase_intent_open_exists") {
        const open = await getCurrentPurchaseIntent(undefined, fetcher);
        if (open.status === 200) {
          await rememberOpenPurchase(queryClient, open);
          if (open.data.planId === detail.id) {
            navigation.navigate("Payment", { purchaseIntentId: open.data.id });
            return;
          }
          setShown(shownCentavos);
          openPurchase.ask(open.data);
          return;
        }
      }
      if (code === "payment_pending_exists") {
        navigation.navigate("PaymentStatus");
        return;
      }
      setError(purchaseErrorCopy[code ?? ""] ?? "No pudimos iniciar el pago. Inténtalo de nuevo.");
    } catch {
      price.settle();
      setError("No pudimos iniciar el pago. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen style={styles.screen}>
      <ScreenTopBar
        backLabel={backLabel}
        fullBleed
        onBack={() => navigation.goBack()}
        title={detail.name}
      />
      <FootScrollView
        contentContainerStyle={[styles.content, !wide && styles.contentToEdges]}
        style={!wide && styles.toEdges}
      >
        {/* 09T: what it includes beside the start and the breakdown. */}
        <TabletColumns
          stackGap={spacing.md}
          left={
            <>
              <PlanIncludes
                activeBranchCount={activeBranchCount}
                cancellationWindowMinutes={studioRules?.cancellationWindowMinutes}
                paidPlan={view === undefined ? undefined : holdsPaidPlan(view)}
                plan={detail}
              />
            </>
          }
          right={
            <>
              {renewalStartsOn === undefined ? null : (
                <RenewalStartChooser
                  firstDay={renewalStartsOn}
                  onSelect={chooseDay}
                  selected={nextStart ?? renewalStartsOn}
                />
              )}
              {studioRules === undefined ||
              subscription.isPending ||
              renewalStartsOn !== undefined ? null : (
                <StartDateChooser
                  openingDate={studioRules.openingDate}
                  selected={startsOn}
                  startDateLimitDays={studioRules.startDateLimitDays}
                  today={today}
                  onSelect={chooseDay}
                />
              )}
              {keepsDiscount === null ? null : (
                <Text
                  // Owner, 2026-12-23 (idea 9): loose under the days, no lines.
                  testID="keeps-discount"
                  variant="cuerpo"
                >
                  {`Para mantener tu ${keepsDiscount.percent} % de descuento, elige el ${formatCivilDate(keepsDiscount.day)} o antes.`}
                </Text>
              )}
              {opening === null || renewalStartsOn !== undefined ? null : (
                <Rule text={`Abrimos el ${formatCivilDate(opening)}.`} />
              )}
              {firstStart === null || renewalStartsOn !== undefined ? null : beforeGuestClass ? (
                <NoticeRow danger message={bookedClassRule} />
              ) : (
                <Rule joined={opening === null ? undefined : gap} text={bookedClassRule} />
              )}
              <PlanBreakdown joined={underLine ? gap : undefined} plan={detail} />
              {error === null ? null : <NoticeRow danger message={error} />}
            </>
          }
        />
        {/* Redesign C09 and 09T (rule 27): «Pagar» ends the page, in a 480 column. */}
        <View style={styles.footer} testID="plan-detail-footer">
          <TabletColumn gap={spacing.smd} width={480}>
            <PrimaryButton
              busy={busy}
              label={`Pagar ${formatBolivianos(detail.priceCentavos)}`}
              onPress={() => void continueToPayment(detail.priceCentavos)}
              testID="plan-continue-to-payment"
            />
          </TabletColumn>
        </View>
      </FootScrollView>
      <PriceChangedSheet
        busy={busy}
        change={price.change}
        confirmLabel={(amount) => `Pagar ${amount}`}
        onClose={price.settle}
        onConfirm={() => {
          if (price.change !== null) void continueToPayment(price.change.amountDueCentavos);
        }}
      />
      <ChangePlanSheet
        change={openPurchase}
        onClosed={() => continueToPayment(shown)}
        onSend={() => {
          const open = openPurchase.step?.kind === "asking" ? openPurchase.step.purchase.id : null;
          openPurchase.dismiss();
          if (open !== null) navigation.navigate("Payment", { purchaseIntentId: open });
        }}
        onStatus={() => {
          openPurchase.dismiss();
          navigation.navigate("PaymentStatus");
        }}
        other
      />
    </Screen>
  );
}

/**
 * A quiet rule under the start dates (redesign C09g, kit `regla`), between
 * lines; `joined` that many points under another one, one line parts the two.
 */
function Rule({ joined, text }: { joined?: number; text: string }) {
  return (
    <View style={[styles.rule, joined !== undefined && joinedCard(joined)]}>
      <Text variant="cuerpo">{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.sm, paddingBottom: spacing.lg },
  // C09: a phone's start days run past the side margin, so their scroll view does too.
  contentToEdges: { paddingHorizontal: spacing.lg },
  // «pie-de-accion»: 2 pt more above the line than the page's gap.
  footer: { marginTop: spacing.xxs },
  rule: { ...surfaces.card, paddingVertical: spacing.md },
  screen: { gap: spacing.xs },
  toEdges: { marginHorizontal: -spacing.lg },
});
