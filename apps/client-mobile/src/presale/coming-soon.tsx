import {
  FootScrollView,
  NoticeRow,
  PrimaryButton,
  spacing,
  TabletColumn,
  Text,
  useStudioRules,
  useWideScreen,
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

/** C08m's title, in the screen's own header under «Inicio». */
export const comingSoonTitle = "Muy pronto abrimos Emma Pilates Studio";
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
 * Elige tu plan while no Plan is visible (C08m, 08Tm), under the screen's
 * header with `comingSoonTitle`: what the studio offers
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
  const wide = useWideScreen();
  return (
    <FootScrollView contentContainerStyle={styles.content} testID="coming-soon">
      <TabletColumn gap={spacing.smLg} width={720}>
        <Text variant="cuerpo-grande">Esto es lo que vas a encontrar:</Text>
        <ProfileRowCard>
          {offer.map((rule) => (
            <RuleRow key={rule.title} {...rule} />
          ))}
        </ProfileRowCard>
      </TabletColumn>
      {/* C08m: the button sits at the phone's foot; 08Tm: right under the list. */}
      {wide ? null : <View style={styles.spacer} />}
      <TabletColumn width={720}>
        {asked ? (
          <NoticeRow icon="check" message={askedLine} testID="coming-soon-asked" />
        ) : onAsk === undefined ? null : (
          <PrimaryButton busy={busy} label={askLabel} onPress={onAsk} testID="coming-soon-ask" />
        )}
      </TabletColumn>
    </FootScrollView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, gap: spacing.smLg, paddingBottom: spacing.lg },
  spacer: { flex: 1, minHeight: spacing.md },
});
