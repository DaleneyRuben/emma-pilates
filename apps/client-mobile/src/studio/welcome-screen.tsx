import {
  FootScrollView,
  PrimaryButton,
  Screen,
  spacing,
  Text,
  TextButton,
  useIsTablet,
} from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { useClientFetcher } from "../client-fetcher";
import { ProfileRowCard } from "../profile/profile-rows";
import { RuleRow } from "./rule-row";
import { useCancellationWindow, useIsGuest, welcomeTips } from "./studio-rules";

/** Follow-up 332 (M0): the one welcome, the first time a Client signs in. */
export function WelcomeScreen({
  firstName,
  onRules,
  onStart,
}: {
  firstName: string | null;
  onRules: () => void;
  onStart: () => void;
}) {
  const fetcher = useClientFetcher();
  const window = useCancellationWindow(fetcher);
  const guest = useIsGuest(fetcher);
  // 27T: the tablet drops the lead line; the phone keeps it (C27).
  const tablet = useIsTablet();
  return (
    <Screen decoration="rama" style={styles.screen} testID="welcome-screen">
      <FootScrollView contentContainerStyle={styles.content}>
        <View style={styles.greeting}>
          {firstName === null ? null : <Text variant="compacto-600">{`Hola, ${firstName}`}</Text>}
          <Text accessibilityRole="header" variant="titulo-bienvenida">
            Bienvenida a Emma Pilates Studio
          </Text>
          {tablet ? null : <Text variant="cuerpo-grande">Tres cosas para tu primera clase:</Text>}
        </View>
        <ProfileRowCard>
          {welcomeTips(window, guest).map((tip) => (
            <RuleRow key={tip.title} {...tip} />
          ))}
        </ProfileRowCard>
        <View style={styles.spacer} />
        <PrimaryButton label="Empezar" onPress={onStart} testID="welcome-start" />
        <TextButton
          label="Ver cómo funciona el estudio"
          onPress={onRules}
          style={styles.rulesLink}
        />
      </FootScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, gap: spacing.smLg, paddingBottom: spacing.lg },
  greeting: { gap: spacing.smd, marginTop: 40 },
  rulesLink: { alignSelf: "center" },
  screen: { flex: 1 },
  spacer: { flex: 1 },
});
