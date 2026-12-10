import { Screen, spacing, Text } from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { BackBar } from "../ui/back-bar";

/**
 * A placeholder for a redesign round 2 screen whose route exists before the
 * screen does (implementation plan, P0C). The phase 1 package that owns the
 * screen replaces it; package Z deletes this file once none is left.
 */
export function StubScreen({
  children,
  params,
  testID,
  title,
}: {
  children?: ReactNode;
  /** The route's params, shown so a spec or a tester sees what it opened with. */
  params?: Readonly<Record<string, unknown>>;
  testID: string;
  title: string;
}) {
  const navigation = useNavigation<{ canGoBack: () => boolean; goBack: () => void }>();
  return (
    <Screen style={styles.screen}>
      <BackBar
        onBack={navigation.canGoBack() ? () => navigation.goBack() : undefined}
        title={title}
      />
      <View style={styles.body} testID={testID}>
        {children}
        <Text variant="compacto">Pantalla en preparación.</Text>
        {params === undefined ? null : (
          <Text testID={`${testID}-params`} variant="compacto">
            {JSON.stringify(params)}
          </Text>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { gap: spacing.md, paddingTop: spacing.lg },
  screen: { paddingHorizontal: spacing.lg },
});
