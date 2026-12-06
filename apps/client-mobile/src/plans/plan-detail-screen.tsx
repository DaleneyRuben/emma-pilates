import {
  type ClientSubscriptionDto,
  createPurchaseIntent,
  getCurrentPurchaseIntent,
  getGetCurrentPurchaseIntentQueryKey,
  useGetCurrentClientSubscription,
  useGetPlan,
  useListBranches,
} from "@pilates/api-contracts";
import {
  addCivilDays,
  boliviaCivilDate,
  NextPlanStartChooser,
  NoticeRow,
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
  useStudioRules,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { randomUUID } from "expo-crypto";
import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { useBackLabel } from "../ui/back-label";
import { useClientFetcher } from "../client-fetcher";
import { PlanBreakdown, PlanHero, PlanIncludes } from "./plan-detail-parts";
import { formatBolivianos } from "./plan-format";
import { PlanDetailLoading } from "./plans-loading";

type PlanDetailNavigation = {
  goBack: () => void;
  navigate: (screen: "Payment" | "PaymentStatus", params?: { purchaseIntentId: string }) => void;
};

const purchaseErrorCopy: Record<string, string> = {
  subscription_not_expired: "Tu plan actual sigue activo. Podrás comprar uno nuevo cuando venza.",
  plan_not_purchasable: "Este plan no está disponible para compra.",
  start_date_out_of_window: "Esa fecha de inicio no está disponible.",
  future_subscription_exists: "Ya tienes un plan siguiente.",
  start_date_before_booked_class:
    "Tienes una clase reservada con tu acceso actual. Elige un inicio después de esa clase.",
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

export function PlanDetailScreen({ route }: { route: { params: { planId: string } } }) {
  const navigation = useNavigation<PlanDetailNavigation>();
  const backLabel = useBackLabel();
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
  const [chosenStart, setChosenStart] = useState<string | undefined>(undefined);
  const [nextStart, setNextStart] = useState<string | undefined>(undefined);

  if (plan.isPending) {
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

  if (plan.isError || plan.data.status !== 200) {
    return (
      <Screen style={styles.screen}>
        <ScreenTopBar
          backLabel={backLabel}
          fullBleed
          onBack={() => navigation.goBack()}
          title="Detalle del plan"
        />
        <QueryFailure label="No pudimos cargar el plan." onRetry={() => void plan.refetch()} />
      </Screen>
    );
  }

  const detail = plan.data.data;
  const price = formatBolivianos(detail.priceCentavos);
  const view = subscription.data?.status === 200 ? subscription.data.data : undefined;
  const renewalStartsOn = view?.renewalStartsOn;
  const firstStart = firstStartAfterGuestClass(view, today, new Date());
  const startsOn = chosenStart ?? firstStart ?? today;
  const beforeGuestClass = firstStart !== null && startsOn < firstStart;

  // A Purchase Intent freezes the amount to transfer: the Plan's full price,
  // since Credit is retired (PAY-005).
  const continueToPayment = async () => {
    setError(null);
    setBusy(true);
    const headers = { "idempotency-key": randomUUID() };
    try {
      const created = await createPurchaseIntent(
        {
          planId: detail.id,
          startsOn: renewalStartsOn === undefined ? startsOn : (nextStart ?? renewalStartsOn),
        },
        { headers },
        fetcher,
      );
      if (created.status === 201) {
        await queryClient.invalidateQueries({ queryKey: getGetCurrentPurchaseIntentQueryKey() });
        navigation.navigate("Payment", { purchaseIntentId: created.data.id });
        return;
      }
      const code = problemCode(created.data);
      if (code === "purchase_intent_open_exists") {
        const open = await getCurrentPurchaseIntent(undefined, fetcher);
        if (open.status === 200) {
          navigation.navigate("Payment", { purchaseIntentId: open.data.id });
          return;
        }
      }
      if (code === "payment_pending_exists") {
        navigation.navigate("PaymentStatus");
        return;
      }
      setError(purchaseErrorCopy[code ?? ""] ?? "No pudimos iniciar el pago. Inténtalo de nuevo.");
    } catch {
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
      <ScrollView contentContainerStyle={styles.content}>
        {/* 09T: the price and what it includes beside the start and the breakdown. */}
        <TabletColumns
          left={
            <>
              <PlanHero plan={detail} />
              <PlanIncludes
                activeBranchCount={activeBranchCount}
                cancellationWindowMinutes={studioRules?.cancellationWindowMinutes}
                plan={detail}
              />
            </>
          }
          right={
            <>
              {renewalStartsOn === undefined ? null : (
                <NextPlanStartChooser
                  currentPlan="Tu plan actual"
                  firstDay={renewalStartsOn}
                  onSelect={setNextStart}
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
                  onSelect={setChosenStart}
                />
              )}
              {firstStart === null || renewalStartsOn !== undefined ? null : beforeGuestClass ? (
                <NoticeRow danger message={bookedClassRule} />
              ) : (
                <Rule text={bookedClassRule} />
              )}
              <PlanBreakdown plan={detail} />
              {error === null ? null : <NoticeRow danger message={error} />}
            </>
          }
        />
        {/* Redesign C09 and 09T (rule 27): the line and «Pagar» end the page, in a 480 column. */}
        <View style={styles.footer} testID="plan-detail-footer">
          <TabletColumn gap={spacing.smd} width={480}>
            <Text style={styles.note} variant="secundario">
              Pagas por QR y subes tu comprobante
            </Text>
            <PrimaryButton
              busy={busy}
              label={`Pagar ${price}`}
              onPress={() => void continueToPayment()}
              testID="plan-continue-to-payment"
            />
          </TabletColumn>
        </View>
      </ScrollView>
    </Screen>
  );
}

/** A quiet rule under the start dates (redesign C09g, kit `regla`): a white card. */
function Rule({ text }: { text: string }) {
  return (
    <View style={styles.rule}>
      <Text variant="cuerpo">{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.sm, paddingBottom: spacing.lg },
  // «pie-de-accion»: 2 pt more above the line than the page's gap.
  footer: { marginTop: spacing.xxs },
  note: { textAlign: "center" },
  rule: { ...surfaces.card, paddingHorizontal: spacing.mdLg, paddingVertical: spacing.md },
  screen: { gap: spacing.lg },
});
