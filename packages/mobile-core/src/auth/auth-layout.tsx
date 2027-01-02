import type { PropsWithChildren, ReactNode, RefObject } from "react";
import { StyleSheet, View } from "react-native";

import { FormScrollView } from "../ui/form-scroll-view";
import { clearOfBranch } from "../ui/ground";
import { Screen } from "../ui/screen";
import { ScreenHeader } from "../ui/screen-header";
import { useIsTablet } from "../ui/tablet-layout";
import { Text } from "../ui/text";
import { colors, radii, shadows, spacing } from "../ui/tokens";
import { type AuthTopBar, TabletAuthScreen } from "./auth-tablet-sheet";
import { BrandLogoImage } from "./brand-logo-image";

/** The white capsule of the team's entrance (E-A01, E-A04). */
export function TeamAccessBadge({ start = false }: { start?: boolean }) {
  return (
    <View style={[styles.teamBadge, start && styles.teamBadgeStart]} testID="team-access-badge">
      <Text variant="etiqueta">Acceso del equipo</Text>
    </View>
  );
}

/**
 * An access form of either app (follow-up 385): on a phone its fields stand on
 * the ground, under the small logo (C21, E-A06) or the way back and its title
 * (C20, E-A04); on a tablet they are in the sheet (21T, E-A06T). What the form
 * ended in is `ResultScreen`.
 */
export function AuthenticationScreen({
  actions,
  children,
  eyebrow,
  form = false,
  revealEndWithKeyboard = false,
  revealErrorOn = 0,
  revealOpened,
  revealTopOn = null,
  teamAccess = false,
  title,
  topBar,
}: PropsWithChildren<{
  /** The buttons and links after the fields. */
  actions?: ReactNode;
  /** A small uppercase line over the title, such as «Activar cuenta». */
  eyebrow?: string;
  /** The page is a form (C21, 21T): no branch on its ground. */
  form?: boolean;
  /** Scroll to the end above the keyboard, while the last field has it (C01b3). */
  revealEndWithKeyboard?: boolean;
  /** Counts the sends with a field in red: the form goes to the first one. */
  revealErrorOn?: number;
  /** A block that just opened and must show (12A). */
  revealOpened?: RefObject<View | null>;
  /** A notice above the fields: the form scrolls to its top when it appears (E2). */
  revealTopOn?: string | null;
  /** The team's capsule, «Acceso del equipo» (E-A04). */
  teamAccess?: boolean;
  title?: string;
  /** The way back and the title, in place of the logo (C20, «Cambiar correo»). */
  topBar?: AuthTopBar;
}>) {
  // Rule A (follow-ups 317, 318): a page with no way back and no form draws
  // the branch; a form or a page with «‹» leaves it out, on every size.
  const ground = topBar === undefined && !form ? "rama" : "none";
  const reveal = { revealEndWithKeyboard, revealErrorOn, revealOpened, revealTopOn };
  if (useIsTablet()) {
    return (
      <TabletAuthScreen
        {...reveal}
        actions={actions}
        badge={teamAccess ? <TeamAccessBadge /> : null}
        decoration={ground}
        eyebrow={eyebrow}
        title={title}
        topBar={topBar}
      >
        {children}
      </TabletAuthScreen>
    );
  }
  const besideBranch = ground === "rama" && clearOfBranch;

  return (
    <Screen decoration={ground} style={styles.screen}>
      <FormScrollView {...reveal} band contentContainerStyle={styles.content}>
        {topBar === undefined ? (
          <ScreenHeader>
            <View style={styles.bandBody}>
              <BrandLogoImage style={styles.brandLogo} width={132} />
            </View>
          </ScreenHeader>
        ) : (
          <ScreenHeader {...topBar} />
        )}
        <View style={styles.panel} testID="authentication-panel">
          {teamAccess ? <TeamAccessBadge start /> : null}
          {eyebrow === undefined ? null : <Text variant="etiqueta">{eyebrow}</Text>}
          {title === undefined ? null : (
            <View style={besideBranch}>
              <Text accessibilityRole="header" variant="titulo-pagina">
                {title}
              </Text>
            </View>
          )}
          {children}
        </View>
        {actions === undefined ? null : (
          <View style={styles.actions} testID="auth-actions">
            {actions}
          </View>
        )}
      </FormScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { gap: spacing.sm },
  bandBody: { gap: spacing.md, paddingBottom: spacing.xs, paddingTop: spacing.xl },
  // C21: `width:132px;align-self:flex-start;margin:-6px 0 2px -6px`.
  brandLogo: { alignSelf: "flex-start", marginBottom: 2, marginLeft: -6, marginTop: -6 },
  // A phone-width column, centred on a wide phone instead of stretched.
  content: {
    alignSelf: "center",
    flexGrow: 1,
    gap: spacing.md,
    maxWidth: 480,
    paddingBottom: spacing.xxl,
    width: "100%",
  },
  panel: { gap: spacing.md, marginTop: spacing.xs },
  screen: { backgroundColor: colors.surface },
  // E-A01: `height:26px;padding:0 11px`, lifted by the button shadow.
  teamBadge: {
    ...shadows.button,
    alignSelf: "center",
    backgroundColor: colors.card,
    borderRadius: radii.pill,
    height: 26,
    justifyContent: "center",
    paddingHorizontal: 11,
  },
  teamBadgeStart: { alignSelf: "flex-start" },
});
