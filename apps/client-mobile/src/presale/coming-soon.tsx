import { colors, Glyph, PrimaryButton, Text, useStudioRules } from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { useClientFetcher } from "../client-fetcher";
import { LastLayer, LayerGround, LayerHead, layerStyle } from "../plans/layer";
import { threeTones } from "../plans/layer-tones";
import type { PlanLayout } from "../plans/plan-layout";
import type { Rule } from "../studio/rule-row";

/**
 * Follow-up 338b (owner 2026-12-17, Opción 2): the studio has no visible Plan
 * yet. The studio rules say so: without one there is no cheapest price.
 * Undefined until the rules are read, so nothing flashes before they arrive.
 */
export function useNoVisiblePlan(): boolean | undefined {
  const rules = useStudioRules(useClientFetcher());
  return rules === undefined ? undefined : rules.plansFromPriceCentavos === null;
}

export const askLabel = "Avísame cuando empiece la preventa";
export const askedLine = "Te avisaremos cuando empiece la preventa.";
/** C03s, 03Ts: Reservar while there is no schedule. */
export const scheduleComingSoon = "El horario llega muy pronto.";
export const seeWhatsComing = "Ver lo que viene";

// C08m: «Esto es lo que vas a encontrar:», the owner's class types first.
const offer: readonly Rule[] = [
  {
    icon: "walk",
    title: "Reformer, Mat, Barre, Prenatal y 60+",
    detail: "Clases en grupos pequeños.",
  },
  { icon: "leaf", title: "Nutricionista", detail: "Evaluación nutricional en el estudio." },
  { icon: "pin", title: "Achumani", detail: "Av. García Lanza esquina calle 9, edificio Dcoral" },
];

/**
 * Elige tu plan while no Plan is visible (C08m, 08Tm), under the drawing and
 * its own title: one layer for each thing the studio offers and, in the last
 * one, «Avísame» or, once she asked, the neutral line in its place (C08m2).
 */
export function ComingSoonWelcome({
  asked,
  busy = false,
  layout,
  onAsk,
}: {
  asked: boolean;
  busy?: boolean;
  layout: PlanLayout;
  onAsk: () => void;
}) {
  const { largeType, tablet } = layout;
  // On a phone the address breaks where the board does, not before «Dcoral».
  const inLines = (detail: string) =>
    tablet || largeType ? detail : detail.replace("esquina ", "esquina\n");
  return (
    <View testID="coming-soon">
      <LayerHead layout={layout}>
        <Text style={styles.intro} variant="cuerpo">
          Esto es lo que vas a encontrar:
        </Text>
      </LayerHead>
      {offer.map(({ detail = "", icon, title }, place) => (
        <View
          accessibilityLabel={`${title}. ${detail}`}
          accessible
          key={title}
          style={[layerStyle(layout, threeTones[place]!), styles.row, !tablet && styles.rowPhone]}
          testID="coming-soon-layer"
        >
          <LayerGround layout={layout} tone={threeTones[place]!} />
          <View style={[styles.disc, threeTones[place] === "rose" && styles.discOnRose]}>
            <Glyph color={colors.text} name={icon} size={tablet ? 24 : 20} strokeWidth={1.7} />
          </View>
          <View style={styles.words}>
            <Text variant="valor">{title}</Text>
            <Text variant={tablet ? "cuerpo" : "compacto"}>{inLines(detail)}</Text>
          </View>
        </View>
      ))}
      <LastLayer layout={layout}>
        <View style={styles.column}>
          {asked ? (
            <View accessible style={styles.asked} testID="coming-soon-asked">
              <Glyph color={colors.text} name="check" size={18} strokeWidth={1.7} />
              <Text style={styles.askedLine} variant="compacto">
                {askedLine}
              </Text>
            </View>
          ) : (
            <PrimaryButton
              busy={busy}
              label={askLabel}
              onPress={onAsk}
              size="large"
              testID="coming-soon-ask"
              tight="narrow"
            />
          )}
        </View>
      </LastLayer>
    </View>
  );
}

const styles = StyleSheet.create({
  asked: {
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: 18,
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
    minHeight: 56,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  askedLine: { flexShrink: 1 },
  column: { alignSelf: "center", maxWidth: 460, width: "100%" },
  disc: {
    alignItems: "center",
    backgroundColor: colors.secondaryTint,
    borderRadius: 20,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  discOnRose: { backgroundColor: colors.card },
  intro: { marginBottom: 4, textAlign: "center" },
  row: { alignItems: "center", flexDirection: "row", gap: 12 },
  rowPhone: { minHeight: 0 },
  words: { flex: 1, gap: 2 },
});
