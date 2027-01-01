import { useContext, type PropsWithChildren, type ReactNode, type RefObject } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";
import { Polyline } from "react-native-svg";

import { FormScrollView } from "../ui/form-scroll-view";
import { LineIcon } from "../ui/line-icon";
import { Screen } from "../ui/screen";
import { tabletPageMargin } from "../ui/tablet-layout";
import { Text } from "../ui/text";
import { colors, radii, shadows, spacing } from "../ui/tokens";
import { BrandLogoImage } from "./brand-logo-image";

/** `20T`/`21T`: the logo is 300 pt over the sheet (01T's sign-in keeps 380). */
const logoWidth = 300;

/** The way back and the page's title over an access form or its result. */
export type AuthTopBar = { backLabel?: string; onBack: () => void; title: string };

/**
 * A pre-session page of either app on a tablet (`20T`, `21T`, `E-A04T`,
 * `E-A06T`): the logo on the ground and a 560 pt white sheet anchored to the
 * bottom, holding the page's title, text, fields and actions in that order.
 */
export function TabletAuthScreen({
  actions,
  badge,
  children,
  decoration,
  eyebrow,
  revealEndWithKeyboard = false,
  revealErrorOn = 0,
  revealOpened,
  revealTopOn = null,
  title,
  topBar,
}: PropsWithChildren<{
  actions?: ReactNode;
  /** The team's capsule under the logo, as on its sign-in (E-A04T, E-A14T). */
  badge?: ReactNode;
  /** The phone twin's ground (follow-up 317); none given, the sheet's own rule. */
  decoration?: "none" | "rama";
  eyebrow?: string;
  /** Scroll to the end above the keyboard while the last field has it (C01b3, #6). */
  revealEndWithKeyboard?: boolean;
  /** Counts the sends with a field in red: the form goes to the first one. */
  revealErrorOn?: number;
  /** A block that just opened and must show (12A). */
  revealOpened?: RefObject<View | null>;
  /** A notice above the fields: the form scrolls to its top when it appears (E2). */
  revealTopOn?: string | null;
  title?: string;
  topBar?: AuthTopBar;
}>) {
  const bottom = useContext(SafeAreaInsetsContext)?.bottom ?? 0;
  const heading = topBar?.title ?? title;
  return (
    <Screen
      // Kit `deco` (audit row 19, 01Tb): a form with its way back has no branch.
      decoration={decoration ?? (topBar === undefined ? "rama" : "none")}
      edges={sheetEdges}
      style={styles.screen}
    >
      <FormScrollView
        contentContainerStyle={styles.content}
        fade={false}
        revealEndWithKeyboard={revealEndWithKeyboard}
        revealErrorOn={revealErrorOn}
        revealOpened={revealOpened}
        revealTopOn={revealTopOn}
      >
        <View style={styles.hero} testID="tablet-auth-hero">
          {topBar === undefined ? null : (
            // Audit (rule 1): on a tablet too the back control names where it goes, «‹ Iniciar sesión».
            <Pressable
              accessibilityLabel={
                topBar.backLabel === undefined ? "Volver" : `Volver a ${topBar.backLabel}`
              }
              accessibilityRole="button"
              hitSlop={spacing.xs}
              onPress={topBar.onBack}
              style={({ pressed }) => [styles.back, pressed && styles.pressed]}
              testID="back-bar"
            >
              <View style={styles.backDisc} testID="back-disc">
                <LineIcon color={colors.text} size={18} strokeWidth={1.7} testID="back-chevron">
                  <Polyline points="15,5 8,12 15,19" />
                </LineIcon>
              </View>
              {topBar.backLabel === undefined ? null : (
                <Text variant="compacto-600">{topBar.backLabel}</Text>
              )}
            </Pressable>
          )}
          <BrandLogoImage width={logoWidth} />
          {badge}
        </View>
        <View
          style={[styles.sheet, { paddingBottom: spacing.xxxl + bottom }]}
          testID="authentication-panel"
        >
          {eyebrow === undefined ? null : <Text variant="etiqueta">{eyebrow}</Text>}
          {heading === undefined ? null : (
            <Text accessibilityRole="header" variant="titulo-pagina">
              {heading}
            </Text>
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
  actions: { gap: spacing.md },
  back: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    left: tabletPageMargin,
    minHeight: 44,
    position: "absolute",
    top: spacing.lg,
  },
  // 01Tb, 20T: a 36 pt white disc lifted by the button shadow.
  backDisc: {
    ...shadows.button,
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: 18,
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  content: { flexGrow: 1 },
  hero: {
    alignItems: "center",
    flexGrow: 1,
    // E-A14T: 22 between the logo and the team's capsule.
    gap: 22,
    justifyContent: "center",
    paddingBottom: spacing.xxl,
    paddingHorizontal: tabletPageMargin,
    paddingTop: 64,
  },
  pressed: { opacity: 0.6 },
  // Redesign (lote 6): the logo and the sheet stand on the ground.
  screen: { backgroundColor: colors.background, padding: 0 },
  sheet: {
    ...shadows.sheet,
    alignSelf: "center",
    backgroundColor: colors.card,
    borderTopLeftRadius: radii.band,
    borderTopRightRadius: radii.band,
    gap: spacing.mdLg,
    maxWidth: 560,
    // 01Tb, 01Tc, 01Tm.
    paddingHorizontal: 40,
    paddingTop: 34,
    width: "100%",
  },
});
