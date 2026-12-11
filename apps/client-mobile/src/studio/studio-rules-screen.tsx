import { FootScrollView, Screen, ScreenTopBar, SectionTitle, spacing } from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { StyleSheet, View } from "react-native";

import { useClientFetcher } from "../client-fetcher";
import { ProfileRowCard } from "../profile/profile-rows";
import { RuleRow } from "./rule-row";
import { studioRuleSections, useCancellationWindow } from "./studio-rules";

/** Follow-up 332 (M1): «Cómo funciona el estudio», every rule in one place. */
export function StudioRulesScreen() {
  const navigation = useNavigation();
  const window = useCancellationWindow(useClientFetcher());
  return (
    <Screen style={styles.screen}>
      <ScreenTopBar
        backLabel="Perfil"
        fullBleed
        onBack={() => navigation.goBack()}
        title="Cómo funciona el estudio"
      />
      <FootScrollView contentContainerStyle={styles.content}>
        {studioRuleSections(window).map((section) => (
          <View key={section.title} testID={`studio-rules-${section.title}`}>
            <SectionTitle>{section.title}</SectionTitle>
            <ProfileRowCard>
              {section.rules.map((rule) => (
                <RuleRow key={rule.title} {...rule} />
              ))}
            </ProfileRowCard>
          </View>
        ))}
      </FootScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.smLg, paddingBottom: spacing.xl },
  screen: { gap: spacing.lg },
});
