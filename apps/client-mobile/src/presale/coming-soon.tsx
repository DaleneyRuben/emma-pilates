import {
  FootScrollView,
  NoticeRow,
  PrimaryButton,
  spacing,
  Text,
  useStudioRules,
} from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { useClientFetcher } from "../client-fetcher";
import { ProfileRowCard } from "../profile/profile-rows";
import { RuleRow, type Rule } from "../studio/rule-row";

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
 * Elige tu plan while no Plan is visible (C08m, 08Tm): what the studio offers
 * and «Avísame», or, once she asked, the neutral line in its place (C08m2).
 * Without `onAsk` the button is left out.
 */
export function ComingSoonWelcome({
  asked,
  busy = false,
  onAsk,
}: {
  asked: boolean;
  busy?: boolean;
  onAsk?: () => void;
}) {
  return (
    <FootScrollView contentContainerStyle={styles.content} testID="coming-soon">
      <Text accessibilityRole="header" variant="titulo-pagina">
        Muy pronto abrimos Emma Pilates Studio
      </Text>
      <Text variant="cuerpo">Esto es lo que vas a encontrar:</Text>
      <ProfileRowCard>
        {offer.map((rule) => (
          <RuleRow key={rule.title} {...rule} />
        ))}
      </ProfileRowCard>
      <View style={styles.spacer} />
      {asked ? (
        <NoticeRow icon="check" message={askedLine} testID="coming-soon-asked" />
      ) : onAsk === undefined ? null : (
        <PrimaryButton busy={busy} label={askLabel} onPress={onAsk} testID="coming-soon-ask" />
      )}
    </FootScrollView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, gap: spacing.smLg, paddingBottom: spacing.lg },
  spacer: { flex: 1, minHeight: spacing.md },
});
