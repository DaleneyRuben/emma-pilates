import type { ClientSubscriptionDto, ClientSubscriptionSummaryDto } from "@pilates/api-contracts";
import {
  formatBolivianos,
  illustrationAspect,
  illustrations,
  PrimaryButton,
  Text,
} from "@pilates/mobile-core";
import type { ReactElement } from "react";
import {
  Image,
  type RefreshControlProps,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { formatCivilDate } from "../home/home-format";
import { planCount } from "../home/plan-classes";
import { PinkArch } from "../ui/drawn-top";
import { endedPlanLayout } from "./ended-plan-layout";
import { MiPlanPage } from "./mi-plan-page";
import { DetailRows } from "./subscription-parts";

const title = ["Elige tu", "próximo", "plan"];

/** The room the last plan's rows take beside the arch, from its foot up. */
const besideHeight = 250;

/**
 * C12b (follow-up 361): the plan ended or its purchase was voided. The next
 * plan first, with the friend in her arch, and the last one as rows.
 */
export function EndedPlan({
  data,
  onBack,
  onPlans,
  plansFromPriceCentavos,
  recommendation,
  refreshControl,
  subscription,
}: {
  data: ClientSubscriptionDto;
  onBack: () => void;
  onPlans: () => void;
  /** Without it, no price is said. */
  plansFromPriceCentavos: number | null | undefined;
  /** Null once the plan is no longer sold. */
  recommendation: string | null;
  refreshControl?: ReactElement<RefreshControlProps>;
  subscription: ClientSubscriptionSummaryDto;
}) {
  const { fontScale, height, width } = useWindowDimensions();
  const { top: insetTop } = useSafeAreaInsets();
  const {
    arch,
    branch,
    gaps,
    priceBelow,
    tablet,
    title: titleVariant,
    top,
  } = endedPlanLayout({
    fontScale,
    height,
    insetTop,
    width,
  });
  const { founderRenewalDeadline, voidedOn } = data;
  const { left, of } = planCount(subscription, "expired");
  // The server keeps the pass's older name.
  const name = subscription.guestPass ? "Clase de invitada" : subscription.planName;
  const from =
    plansFromPriceCentavos == null
      ? null
      : ["Paquetes", `desde ${formatBolivianos(plansFromPriceCentavos)}.`];
  const priceVariant = tablet ? "cuerpo-19" : "cuerpo-17";
  const rows: [string, string][] = [
    voidedOn == null
      ? ["Venció", formatCivilDate(subscription.endsOn)]
      : ["Compra anulada", formatCivilDate(voidedOn)],
    ["Clases disponibles", `${left} de ${of}`],
    ...(recommendation === null ? [] : [["Recomendado", recommendation] as [string, string]]),
    ["Empezó", formatCivilDate(subscription.startsOn)],
  ];
  const lying = tablet && width > height;

  return (
    <MiPlanPage
      branch={branch}
      main={
        <View>
          <View style={[styles.head, { height: arch.height }]}>
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              pointerEvents="none"
              style={[styles.arch, { width: arch.width }]}
            >
              <PinkArch {...arch} left={0} testID="ended-plan-arch" top={0}>
                <Image
                  source={illustrations.welcome}
                  style={[
                    styles.friend,
                    { height: arch.width / illustrationAspect.welcome, width: arch.width },
                  ]}
                />
              </PinkArch>
            </View>
            <View style={{ marginRight: arch.width + gaps.arch }} testID="subscription-hero">
              <Text tone="onRose" variant="etiqueta">
                Mi plan
              </Text>
              <Text
                accessibilityLabel={title.join(" ")}
                accessibilityRole="header"
                // Its size by the screen and by the type is the sheet's.
                maxFontSizeMultiplier={1}
                style={{ marginTop: gaps.title }}
                variant={titleVariant}
              >
                {title.join("\n")}
              </Text>
              {from === null || priceBelow ? null : (
                <Text
                  accessibilityLabel={from.join(" ")}
                  style={{ marginTop: gaps.price }}
                  variant={priceVariant}
                >
                  {from.join("\n")}
                </Text>
              )}
            </View>
          </View>
          <View testID="subscription-purchase">
            {from === null || !priceBelow ? null : (
              <Text style={[styles.centred, { marginTop: gaps.price }]} variant={priceVariant}>
                {from.join(" ")}
              </Text>
            )}
            <View style={{ marginTop: from === null && priceBelow ? 18 : gaps.button }}>
              <PrimaryButton label="Comprar un plan" onPress={onPlans} />
            </View>
            {/* Idea 9 (owner, 2026-12-23): it stays after the plan ends. */}
            {founderRenewalDeadline == null ? null : (
              <Text style={[styles.centred, styles.note]} variant="secundario">
                {`Tu próximo plan debe empezar el ${formatCivilDate(founderRenewalDeadline).replaceAll(" ", "\u00A0")} o antes para mantener tu 15\u00A0% de descuento.`}
              </Text>
            )}
          </View>
        </View>
      }
      more={
        <View style={lying && { marginTop: arch.height - besideHeight }}>
          <DetailRows rows={rows} title={`Último plan · ${name}`} />
        </View>
      }
      onBack={onBack}
      refreshControl={refreshControl}
      top={top}
    />
  );
}

const styles = StyleSheet.create({
  arch: { bottom: 0, position: "absolute", right: 0, top: 0 },
  centred: { textAlign: "center" },
  friend: { bottom: 0, left: 0, position: "absolute" },
  head: { justifyContent: "center" },
  note: { alignSelf: "center", marginTop: 10, maxWidth: 320 },
});
