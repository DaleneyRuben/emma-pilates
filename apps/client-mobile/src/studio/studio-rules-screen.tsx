import {
  FootScrollView,
  Screen,
  ScreenTopBar,
  SectionTitle,
  spacing,
  Text,
  useStudioRules,
} from "@pilates/mobile-core";

import { useTitleGap } from "../ui/title-gap";
import { useNavigation } from "@react-navigation/native";
import { StyleSheet, View } from "react-native";

import { useClientFetcher } from "../client-fetcher";
import { ProfileRowCard } from "../profile/profile-rows";
import { LongerPauseLine } from "./longer-pause-line";
import { RuleRow } from "./rule-row";
import { studioRuleSections, useCancellationWindow, useIsGuest } from "./studio-rules";

/** Follow-up 332 (M1): «Cómo funciona el estudio», every rule in one place. */
export function StudioRulesScreen() {
  const titleGap = useTitleGap({ tablet: spacing.smd });
  const navigation = useNavigation();
  const fetcher = useClientFetcher();
  const window = useCancellationWindow(fetcher);
  const guest = useIsGuest(fetcher);
  const freeClassesPerMonth = useStudioRules(fetcher)?.invitesPerHostPerMonth;
  return (
    <Screen style={titleGap}>
      <ScreenTopBar
        backLabel="Perfil"
        fullBleed
        onBack={() => navigation.goBack()}
        title="Cómo funciona el estudio"
      />
      <FootScrollView contentContainerStyle={styles.content}>
        {studioRuleSections(window, guest, freeClassesPerMonth).map((section) => (
          <View key={section.title} testID={`studio-rules-${section.title}`}>
            <SectionTitle>{section.title}</SectionTitle>
            <ProfileRowCard>
              {section.note === undefined ? (
                section.rules.map((rule) => (
                  <RuleRow key={rule.title} {...rule}>
                    {rule.id === "pause" ? <LongerPauseLine /> : null}
                  </RuleRow>
                ))
              ) : (
                // C28b: until she buys a plan, one line in the card's row padding.
                <Text style={styles.note} variant="secundario">
                  {section.note}
                </Text>
              )}
            </ProfileRowCard>
          </View>
        ))}
      </FootScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.smLg, paddingBottom: spacing.xl },
  note: { paddingVertical: spacing.smLg },
});
