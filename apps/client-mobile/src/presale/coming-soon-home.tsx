import { ShortcutRow, ShortcutRows, ShortcutSection } from "../home/home-shortcuts";
import { HomeStage } from "../home/home-stage";
import { askedLine, askLabel, seeWhatsComing } from "./coming-soon";

/**
 * Inicio's big drawing while no Plan is visible (follow-ups 338b and 360,
 * C02m): «Muy pronto», «Avísame» as the one solid button and «Ver lo que
 * viene». Once she asked, «Te avisaremos» takes the button's place (C02m2).
 */
export function ComingSoonHomeStage({
  asked,
  busy = false,
  onAsk,
  onSeeWhatsComing,
}: {
  asked: boolean;
  busy?: boolean;
  onAsk: () => void;
  onSeeWhatsComing: () => void;
}) {
  return (
    <HomeStage
      action={
        asked
          ? undefined
          : { busy, label: askLabel, onPress: onAsk, testID: "home-coming-soon-ask" }
      }
      eyebrow="Muy pronto"
      second={{ label: seeWhatsComing, onPress: onSeeWhatsComing }}
      testID="home-coming-soon-card"
      title="Abrimos Emma Pilates Studio"
      waits={
        asked ? { icon: "check", message: askedLine, testID: "home-coming-soon-asked" } : undefined
      }
    />
  );
}

/** C02m's shortcuts: the studio and its rules, as nothing can be booked yet. */
export function ComingSoonShortcuts({
  onRules,
  onStudio,
}: {
  onRules: () => void;
  onStudio: () => void;
}) {
  return (
    <ShortcutSection>
      <ShortcutRows>
        <ShortcutRow icon="pin" label="El estudio" onPress={onStudio} />
        <ShortcutRow icon="info" label="Cómo funciona el estudio" onPress={onRules} />
      </ShortcutRows>
    </ShortcutSection>
  );
}
