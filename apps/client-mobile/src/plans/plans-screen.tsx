import {
  useGetCurrentClientSubscription,
  useListPlans,
  type PlanDto,
} from "@pilates/api-contracts";
import {
  BrandToast,
  noOpeningDate,
  QueryFailure,
  Text,
  useStickyNotice,
  useStudioRulesQuery,
} from "@pilates/mobile-core";
import { useIsFocused, useNavigation } from "@react-navigation/native";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

import { PresaleWelcome } from "../presale/presale-request";
import { useBackLabel } from "../ui/back-label";
import { useClientFetcher } from "../client-fetcher";
import { useOpenPurchase } from "../payments/open-purchase";
import { usePaymentStanding } from "../payments/payment-standing";
import { LastLayer, LayerHead, WholeSheet } from "./layer";
import { layerTones } from "./layer-tones";
import { PlanDurationTabs, PlanLayer, SingleClassLayer } from "./plan-cards";
import { currentPlan, type DurationKey, initialDurationTab, planCatalog } from "./plan-catalog";
import { PlanFrame, type PlanFrameProps, usePlanLayout } from "./plan-frame";
import type { PlanLayout } from "./plan-layout";
import { PlansLoading } from "./plans-loading";

/** Set when «Subir otro comprobante» found the rejected Plan no longer sold. */
export type PlansParams = {
  /** She closed her open purchase to choose again: «Compra cerrada» (I2-elige). */
  purchaseClosed?: true;
  rejectedPlanGone?: true;
};

type PlansNavigation = {
  goBack: () => void;
  navigate: (screen: "PlanDetail", params: { planId: string }) => void;
  replace: {
    (screen: "Payment", params: { purchaseIntentId: string }): void;
    (screen: "PaymentStatus"): void;
  };
  setParams: (params: PlansParams) => void;
};

/** The places left the API sends (BKM-019) only while 10 or fewer remain. */
function launchPlacesLeft(plans: readonly PlanDto[]): number | null {
  const counts = plans.flatMap((plan) =>
    plan.launchPlacesLeft === undefined ? [] : [plan.launchPlacesLeft],
  );
  return counts.length === 0 ? null : Math.min(...counts);
}

const scarcityLine = (placesLeft: number) =>
  placesLeft === 1
    ? "¡Queda solo 1 lugar con 15 % de descuento!"
    : `¡Quedan solo ${placesLeft} lugares con 15 % de descuento!`;

const wholeOffer = "Oferta por tiempo limitado · 15 % en tu plan";

/**
 * Walkthrough n.º 13: the launch offer while the 15 % applies to this Client,
 * with the count when few places are left (C08b), centred over the durations.
 * It never says «Fundadora» nor how many places there were.
 */
function LaunchOffer({ layout, placesLeft }: { layout: PlanLayout; placesLeft: number | null }) {
  const line = placesLeft === null ? wholeOffer : scarcityLine(placesLeft);
  // At 320 pt or with large type the offer takes its two lines at the dot.
  const inTwo = layout.narrow || (layout.largeType && !layout.tablet);
  return (
    <Text
      accessibilityLabel={line}
      style={[styles.offer, layout.tablet && styles.offerTablet]}
      testID="plans-launch-banner"
      variant="titulo-fila"
    >
      {inTwo ? line.replace(" · ", "\n") : line}
    </Text>
  );
}

export function PlansScreen({ route }: { route?: { params?: PlansParams } }) {
  const navigation = useNavigation<PlansNavigation>();
  const fetcher = useClientFetcher();
  const rules = useStudioRulesQuery(fetcher);
  const plans = useListPlans({
    fetcher,
    query: { refetchOnMount: "always" },
  });
  // Follow-up 246 §5: while a payment is in review or rejected, every way
  // into Elegir plan opens that payment instead (owner, 2026-11-05: after a
  // rejection, only another receipt for the same Plan).
  // A rejected Plan that is no longer sold opens the list anyway (review of
  // FIX-043), and only the focused screen redirects: a Plans screen left under
  // the payment must not replace itself when the payment turns pending.
  const focused = useIsFocused();
  const payment = usePaymentStanding(fetcher);
  const { pending: paymentPending, standing } = payment;
  // C08c2: the Plan she has, or last had, picks the tab the list opens on.
  const subscription = useGetCurrentClientSubscription({ fetcher });
  const view = subscription.data?.status === 200 ? subscription.data.data : null;
  const blocked =
    standing.kind === "in_review" ||
    (standing.kind === "rejected" && route?.params?.rejectedPlanGone !== true);
  useEffect(() => {
    if (blocked && focused) navigation.replace("PaymentStatus");
  }, [blocked, focused, navigation]);

  const dismissClosed = () => navigation.setParams({ purchaseClosed: undefined });
  const purchaseClosed = useStickyNotice(route?.params?.purchaseClosed, dismissClosed);
  const backLabel = useBackLabel();
  const layout = usePlanLayout();
  const frame = {
    backLabel,
    layout,
    notice:
      purchaseClosed === null ? null : (
        <BrandToast onClose={dismissClosed} title="Compra cerrada" />
      ),
    onBack: () => navigation.goBack(),
  };

  // Known before the Plans are read, so they never flash first.
  const soonFirst = noOpeningDate(rules.data?.status === 200 ? rules.data.data : undefined);
  if (paymentPending || blocked || (!soonFirst && (plans.isPending || rules.isLoading))) {
    return (
      <PlanFrame {...frame}>
        <PlansLoading layout={layout} />
      </PlanFrame>
    );
  }
  const nothingOnSale = <NothingOnSale closed={purchaseClosed !== null} frame={frame} />;
  if (soonFirst && !payment.failed) return nothingOnSale;
  if (plans.isError || plans.data?.status !== 200 || payment.failed) {
    return (
      // Without her payment a Plan would be offered to who already sent a receipt.
      <PlansFailure
        frame={frame}
        onRetry={() => {
          void plans.refetch();
          if (payment.failed) void payment.query.refetch();
        }}
      />
    );
  }
  // Follow-up 338b (C08m): no Plan is visible yet, so what is coming.
  if (plans.data.data.length === 0) return nothingOnSale;
  return (
    <PlanFrame {...frame}>
      <PlanList
        layout={layout}
        onOpen={(planId) => navigation.navigate("PlanDetail", { planId })}
        plans={plans.data.data}
        renewal={currentPlan(view, plans.data.data)}
      />
    </PlanFrame>
  );
}

/**
 * With nothing on sale no purchase starts, but the one she started before is
 * still finished (owner, 2026-12-26): it opens in place of «Muy pronto».
 */
function NothingOnSale({
  closed,
  frame,
}: {
  /** She has just closed her purchase. */
  closed: boolean;
  frame: Omit<PlanFrameProps, "children" | "title">;
}) {
  const navigation = useNavigation<PlansNavigation>();
  const focused = useIsFocused();
  const { purchase, query } = useOpenPurchase(useClientFetcher());
  // The one she closed may still be read as open for a moment.
  const [left, setLeft] = useState<string>();
  if (closed && purchase !== null && purchase.id !== left) setLeft(purchase.id);
  const open = closed || purchase?.id === left ? undefined : purchase?.id;
  useEffect(() => {
    if (open !== undefined && focused) navigation.replace("Payment", { purchaseIntentId: open });
  }, [focused, navigation, open]);
  if (open === undefined && query.data !== undefined) return <PresaleWelcome frame={frame} />;
  if (open === undefined && !query.isFetching) {
    // Unread, she may have one to finish.
    return <PlansFailure frame={frame} onRetry={() => void query.refetch()} />;
  }
  return (
    <PlanFrame {...frame}>
      <PlansLoading layout={frame.layout} />
    </PlanFrame>
  );
}

function PlansFailure({
  frame,
  onRetry,
}: {
  frame: Omit<PlanFrameProps, "children" | "title">;
  onRetry: () => void;
}) {
  return (
    <PlanFrame {...frame}>
      <WholeSheet layout={frame.layout}>
        <View style={styles.failureColumn}>
          <QueryFailure label="No pudimos cargar los planes." onRetry={onRetry} />
        </View>
      </WholeSheet>
    </PlanFrame>
  );
}

/**
 * Follow-ups 332 and 357 (C08c, C08c2): the offer line, the Mensual, Bimestral
 * and Trimestral tabs, one layer for each Plan of that duration, and the Clase
 * suelta always last; without it that layer stays empty and closes the pile. A
 * new client opens on Mensual, a renewal on her Plan's duration.
 */
function PlanList({
  layout,
  onOpen,
  plans,
  renewal,
}: {
  layout: PlanLayout;
  onOpen: (planId: string) => void;
  plans: readonly PlanDto[];
  renewal: PlanDto | null;
}) {
  const { single, tabs } = planCatalog(plans);
  const [chosen, setChosen] = useState<DurationKey | null>(null);
  const selected = tabs.some((tab) => tab.key === chosen)
    ? chosen
    : initialDurationTab(tabs, renewal);
  const shown = tabs.find((tab) => tab.key === selected)?.plans ?? [];
  const tones = layerTones(shown.map((plan) => Boolean(plan.badge?.trim())));
  return (
    <>
      <LayerHead layout={layout}>
        {plans.some((plan) => plan.listPriceCentavos !== undefined) ? (
          <LaunchOffer layout={layout} placesLeft={launchPlacesLeft(plans)} />
        ) : null}
        {/* One duration is no choice: the strip alone looked like a button. */}
        {selected === null || tabs.length < 2 ? null : (
          <PlanDurationTabs layout={layout} onSelect={setChosen} selected={selected} tabs={tabs} />
        )}
      </LayerHead>
      {shown.map((plan, place) => (
        <PlanLayer
          key={plan.id}
          layout={layout}
          onPress={() => onOpen(plan.id)}
          plan={plan}
          tone={tones[place]!}
        />
      ))}
      {single === null ? (
        <LastLayer layout={layout} testID="plans-end" />
      ) : (
        <SingleClassLayer layout={layout} onPress={() => onOpen(single.id)} plan={single} />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  failureColumn: { alignSelf: "center", maxWidth: 460, width: "100%" },
  offer: { marginBottom: 14, textAlign: "center" },
  offerTablet: { marginBottom: 16 },
});
