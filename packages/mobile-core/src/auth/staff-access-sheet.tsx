import { useContext, type PropsWithChildren, type ReactNode } from "react";
import { Image, StyleSheet, View } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

import logo from "../../assets/emma-logo.png";
import { FormScrollView } from "../ui/form-scroll-view";
import type { OutcomeBadgeProps } from "../ui/outcome-badge";
import { Screen } from "../ui/screen";
import { useIsTablet } from "../ui/tablet-layout";
import { Text } from "../ui/text";
import { colors, radii, shadows, spacing } from "../ui/tokens";
import { OutcomeDisc } from "./outcome-disc";

// The logo is 1312 × 565 (the owner's file), as on the sign-in.
const logoAspect = 565 / 1312;

/**
 * A staff link page (E-A06–E-A10): the sign-in's frame, the logo and the
 * branch on the ground and the page in a white sheet anchored to the bottom
 * edge; on a tablet a 480 pt sheet under a 300 pt logo (E-A06T, E-A10T).
 */
export function StaffAccessSheet({
  actions,
  badge,
  children,
  eyebrow,
  title,
}: PropsWithChildren<{
  actions?: ReactNode;
  badge?: OutcomeBadgeProps;
  eyebrow?: string;
  title?: string;
}>) {
  const tablet = useIsTablet();
  const bottom = useContext(SafeAreaInsetsContext)?.bottom ?? 0;
  const logoWidth = tablet ? 300 : 250;
  return (
    <Screen decoration="rama" edges={sheetEdges} style={styles.screen}>
      <FormScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <Image
            accessibilityLabel="Emma Pilates Studio"
            accessibilityRole="image"
            accessible
            resizeMode="contain"
            source={logo}
            style={{ height: Math.round(logoWidth * logoAspect), width: logoWidth }}
          />
        </View>
        <View
          style={[
            styles.sheet,
            tablet ? styles.tabletSheet : styles.phoneSheet,
            { paddingBottom: (tablet ? 52 : spacing.xxxl) + bottom },
          ]}
          testID="staff-access-sheet"
        >
          {badge === undefined ? (
            <View style={styles.heading}>
              {eyebrow === undefined ? null : <Text variant="etiqueta">{eyebrow}</Text>}
              {title === undefined ? null : (
                // E-A06: the form's title is Lora 24 in the sheet.
                <Text accessibilityRole="header" variant="titulo-seccion">
                  {title}
                </Text>
              )}
            </View>
          ) : (
            <>
              <View style={styles.disc}>
                <OutcomeDisc {...badge} surface="result" />
              </View>
              <Text accessibilityRole="header" style={styles.centered} variant="titulo-seccion">
                {title}
              </Text>
            </>
          )}
          {children}
          {actions === undefined ? null : <View style={styles.actions}>{actions}</View>}
        </View>
      </FormScrollView>
    </Screen>
  );
}

/** The sheet owns the bottom edge, so the Screen keeps only the others. */
const sheetEdges = ["top", "left", "right"] as const;

const styles = StyleSheet.create({
  actions: { gap: spacing.sm, marginTop: spacing.xs },
  centered: { textAlign: "center" },
  content: { flexGrow: 1 },
  disc: { alignSelf: "center" },
  heading: { gap: spacing.smd },
  hero: {
    alignItems: "center",
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
  },
  phoneSheet: { paddingHorizontal: spacing.xlSm, paddingTop: spacing.xlLg },
  screen: { backgroundColor: colors.background, padding: 0 },
  sheet: {
    ...shadows.sheet,
    backgroundColor: colors.card,
    borderTopLeftRadius: radii.band,
    borderTopRightRadius: radii.band,
    gap: spacing.mdLg,
  },
  // E-A06T: `align-self:center;width:480px;padding:30px 28px 52px`.
  tabletSheet: {
    alignSelf: "center",
    maxWidth: "100%",
    paddingHorizontal: 28,
    paddingTop: 30,
    width: 480,
  },
});
