import type { ClientSubscriptionDto, ClientSubscriptionSummaryDto } from "@pilates/api-contracts";
import { formatBolivianos, illustrations, PrimaryButton, Text } from "@pilates/mobile-core";
import type { ReactElement } from "react";
import {
  Image,
  type RefreshControlProps,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";

import { shownPlanName } from "../booking/booked-subscription";
import { formatCivilDate } from "../home/home-format";
import { planCount } from "../home/plan-classes";
import { endedPlanLayout } from "./ended-plan-layout";
import { MiPlanPage } from "./mi-plan-page";
import { DetailRows } from "./subscription-parts";

const title = ["Elige tu", "próximo", "plan"];

/** The room the last plan's rows take beside the block, from its foot up. */
const besideHeight = 250;

/**
 * C12b (follow-ups 361, 380 and 383): the plan ended or its purchase was voided.
 * The next plan first, with a ball on its mat, and the last one as rows.
 */
export function EndedPlan({
  data,
  onBack,
  onPlans,
  packagesFromPriceCentavos,
  recommendation,
  refreshControl,
  subscription,
}: {
  data: ClientSubscriptionDto;
  onBack: () => void;
  onPlans: () => void;
  /** Without it, no price is said. */
  packagesFromPriceCentavos: number | null | undefined;
  /** Null once the plan is no longer sold. */
  recommendation: string | null;
  refreshControl?: ReactElement<RefreshControlProps>;
  subscription: ClientSubscriptionSummaryDto;
}) {
  const { fontScale, height, width } = useWindowDimensions();
  const {
    block,
    drawing,
    gaps,
    priceBelow,
    tablet,
    title: titleVariant,
    top,
  } = endedPlanLayout({
    fontScale,
    height,
    width,
  });
  const { founderRenewalDeadline, voidedOn } = data;
  const { left, of } = planCount(subscription, "expired");
  const name = shownPlanName(subscription.planName);
  const from =
    packagesFromPriceCentavos == null
      ? null
      : ["Paquetes", `desde ${formatBolivianos(packagesFromPriceCentavos)}.`];
  const priceVariant = tablet ? "cuerpo" : "cuerpo";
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
      main={
        <View>
          <View style={{ height: block.height }}>
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              pointerEvents="none"
              style={[styles.drawing, { width: drawing.width }]}
            >
              <Image
                source={illustrations.ballAndMat}
                style={[styles.placed, drawing]}
                testID="ended-plan-figure"
              />
            </View>
            <View style={{ marginRight: block.room + gaps.drawing }} testID="subscription-hero">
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
        <View style={lying && { marginTop: block.height - besideHeight }}>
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
  centred: { textAlign: "center" },
  drawing: { bottom: 0, position: "absolute", right: 0, top: 0 },
  note: { alignSelf: "center", marginTop: 10, maxWidth: 320 },
  placed: { position: "absolute" },
});
