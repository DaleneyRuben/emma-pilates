import type { PropsWithChildren, ReactNode, RefObject } from "react";
import { StyleSheet, View } from "react-native";

import { FooterPanel, footerEdges, footerScreen } from "../ui/footer-panel";
import { FormScrollView } from "../ui/form-scroll-view";
import type { OutcomeBadgeProps } from "../ui/outcome-badge";
import { clearOfBranch } from "../ui/ground";
import { Screen } from "../ui/screen";
import { ScreenHeader } from "../ui/screen-header";
import { Text } from "../ui/text";
import { colors, radii, shadows, spacing, surfaces } from "../ui/tokens";
import { useIsTablet, useWideScreen } from "../ui/tablet-layout";
import { BrandLogoImage } from "./brand-logo-image";
import { TabletAuthScreen } from "./auth-tablet-sheet";
import { OutcomeDisc } from "./outcome-disc";
import { StaffAccessSheet } from "./staff-access-sheet";

/** The white capsule under the Staff wordmark (E-A01, E-A04): the team's entrance. */
export function TeamAccessBadge({ start = false }: { start?: boolean }) {
  return (
    <View style={[styles.teamBadge, start && styles.teamBadgeStart]} testID="team-access-badge">
      <Text variant="etiqueta">Acceso del equipo</Text>
    </View>
  );
}

/** Redesign C21, C26: the client's link pages open with the logo, small and at the start. */
function BrandLogo() {
  return <BrandLogoImage style={styles.brandLogo} width={132} />;
}

/**
 * A pre-session page (Rosa Emma): the 200 band with the wordmark, the way back
 * or the outcome, then the page's white card. `actions` sit under the card on
 * the client boards and inside it on the staff ones; `footer` is a fixed white
 * panel at the bottom.
 */
export function AuthenticationScreen({
  actions,
  badge,
  bare = false,
  brand = true,
  children,
  decoration,
  eyebrow,
  footer,
  form = false,
  revealEndWithKeyboard = false,
  revealOpened,
  revealTopOn = null,
  staff = false,
  teamAccess = false,
  title,
  topBar,
}: PropsWithChildren<{
  /** The buttons and links after the card's text. */
  actions?: ReactNode;
  /** A confirmation's outcome: the disc over a centred title (MOB-035). */
  badge?: OutcomeBadgeProps;
  /** The children stand on the screen with no white card around them (C01c3's notice). */
  bare?: boolean;
  /** «Revisa tu correo» and its siblings draw no wordmark. */
  brand?: boolean;
  /** Overrides the kit's `deco` rule (follow-up 317's rule A). */
  decoration?: "none" | "rama";
  /** A small uppercase line over the title, such as «Activar cuenta». */
  eyebrow?: string;
  /** A fixed white panel at the bottom, such as «Crear cuenta». */
  footer?: ReactNode;
  /** The page is a form (C21, 21T): no branch on its ground. */
  form?: boolean;
  /** Scroll to the end above the keyboard, while the last field has it (C01b3). */
  revealEndWithKeyboard?: boolean;
  /** A block that just opened and must show (12A). */
  revealOpened?: RefObject<View | null>;
  /** A notice above the fields: the form scrolls to its top when it appears (E2). */
  revealTopOn?: string | null;
  /** The team boards (E-A05–A10) draw the outcome and its actions in the card. */
  staff?: boolean;
  teamAccess?: boolean;
  title?: string;
  /** The band's way back and title (20, S18, «Cambiar correo»). */
  topBar?: { backLabel?: string; onBack: () => void; title: string };
}>) {
  // Follow-up 289: a Client tablet draws the page as Login A's sheet.
  const wide = useWideScreen();
  const tablet = useIsTablet();
  // E-A06–E-A10: a staff link page (the branded staff pages) is the sign-in's frame.
  if (staff && brand) {
    return (
      <StaffAccessSheet actions={actions} badge={badge} eyebrow={eyebrow} title={title}>
        {children}
      </StaffAccessSheet>
    );
  }
  // Rule A (follow-ups 317, 318): an access page with no way back and no form
  // draws the branch, whatever its title or logo; a form or a page with «‹»
  // leaves it out, on the phone and on the tablet alike.
  const ground = decoration ?? (topBar === undefined && !form ? "rama" : "none");
  if (wide && !staff && !teamAccess) {
    return (
      <TabletAuthScreen
        actions={actions}
        badge={badge}
        decoration={ground}
        eyebrow={eyebrow}
        footer={footer}
        revealEndWithKeyboard={revealEndWithKeyboard}
        revealOpened={revealOpened}
        revealTopOn={revealTopOn}
        title={title}
        topBar={topBar}
      >
        {children}
      </TabletAuthScreen>
    );
  }
  const besideBranch = ground === "rama" && !tablet && clearOfBranch;
  const outcomeOnBand = badge !== undefined && !staff && topBar === undefined;
  const outcomeInCard = badge !== undefined && staff;
  const outcomeOnScreen = badge !== undefined && !staff && topBar !== undefined;
  // Audit SA-02 (E-A05–A10): the staff outcome's title is a sheet's title.
  const outcomeTitle = (
    <Text style={authStyles.centered} variant="titulo-seccion">
      {title}
    </Text>
  );

  return (
    <Screen
      decoration={ground}
      edges={footer === undefined ? undefined : footerEdges}
      style={[styles.screen, footer !== undefined && footerScreen]}
    >
      <FormScrollView
        band
        // E-A04T: the team's header runs full width; only the form is the 480 column.
        contentContainerStyle={[styles.content, teamAccess && styles.contentFull]}
        footer={footer === undefined ? undefined : <FooterPanel>{footer}</FooterPanel>}
        revealEndWithKeyboard={revealEndWithKeyboard}
        revealOpened={revealOpened}
        revealTopOn={revealTopOn}
      >
        {topBar === undefined ? (
          <ScreenHeader>
            <View style={[styles.bandBody, besideBranch]}>
              {brand ? <BrandLogo /> : null}
              {!brand && teamAccess ? <TeamAccessBadge /> : null}
              {/* Audit (C01c, C21b, C26e): the outcome's title alone on the band, left. */}
              {outcomeOnBand ? <Text variant="titulo-pagina">{title}</Text> : null}
            </View>
          </ScreenHeader>
        ) : (
          <ScreenHeader backLabel={topBar.backLabel} onBack={topBar.onBack} title={topBar.title} />
        )}
        <View
          // Redesign C01b, C20: a client form's fields stand on the ground; an
          // outcome page and the staff pages (redrawn in PR 5) keep their card.
          // E-A04: the team's recovery form stands on the ground too.
          style={[
            bare || (badge === undefined && !staff) ? styles.barePanel : styles.panel,
            outcomeInCard && styles.panelOutcome,
            outcomeInCard && topBar !== undefined && styles.panelSent,
            (outcomeOnBand || outcomeOnScreen) && styles.panelResult,
            teamAccess && styles.teamColumn,
            besideBranch,
          ]}
          testID={bare ? "authentication-bare" : "authentication-panel"}
        >
          {teamAccess && topBar !== undefined ? <TeamAccessBadge start /> : null}
          {outcomeInCard ? <OutcomeDisc {...badge} surface="result" /> : null}
          {/* Audit (C01c, C20b, kit `resultado`): the client outcome is a
              left-aligned block, the disc first; under a titled bar its title
              follows in titulo-seccion. */}
          {outcomeOnBand || outcomeOnScreen ? <OutcomeDisc {...badge} surface="result" /> : null}
          {outcomeOnScreen ? <Text variant="titulo-seccion">{title}</Text> : null}
          {outcomeInCard ? outcomeTitle : null}
          {eyebrow === undefined ? null : <Text variant="etiqueta">{eyebrow}</Text>}
          {badge === undefined && title !== undefined ? (
            <Text variant="titulo-pagina">{title}</Text>
          ) : null}
          {children}
          {staff && actions !== undefined ? (
            <View style={styles.cardActions}>{actions}</View>
          ) : null}
        </View>
        {!staff && actions !== undefined ? (
          <View style={styles.actions} testID="auth-actions">
            {actions}
          </View>
        ) : null}
      </FormScrollView>
    </Screen>
  );
}

export const authStyles = StyleSheet.create({
  centered: {
    textAlign: "center",
  },
  /**
   * Deprecated (follow-up 285): the type is the variant's now. Kept empty for
   * the screens that still pass it to `BodyText`; use `<Text variant>` instead.
   */
  emphasized: {},
  /** A link under the actions stands plain on the ground, centred (kit `enlace`, C01c, C20b). */
  link: {
    alignSelf: "center",
  },
  /** Deprecated (follow-up 285): a short note is `<Text variant="secundario">`. */
  small: {},
});

const styles = StyleSheet.create({
  actions: { gap: spacing.sm },
  barePanel: { gap: spacing.md, marginTop: spacing.xs },
  bandBody: { gap: spacing.md, paddingBottom: spacing.xs, paddingTop: spacing.xl },
  // C21: `width:132px;align-self:flex-start;margin:-6px 0 2px -6px`.
  brandLogo: { alignSelf: "flex-start", marginBottom: 2, marginLeft: -6, marginTop: -6 },
  cardActions: { alignSelf: "stretch", gap: spacing.md },
  // A phone-width column, centred on a tablet instead of stretched.
  content: {
    alignSelf: "center",
    flexGrow: 1,
    gap: spacing.md,
    maxWidth: 480,
    paddingBottom: spacing.xxl,
    width: "100%",
  },
  contentFull: { maxWidth: undefined },
  panel: {
    ...surfaces.card,
    gap: spacing.mdLg,
    marginTop: spacing.xs,
    paddingVertical: spacing.xlSm,
  },
  panelOutcome: {
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.xxl - spacing.xs,
  },
  // E-A05: 24 over the disc and 8 under the words.
  panelSent: { paddingBottom: spacing.sm, paddingTop: spacing.xl },
  // Kit `resultado` (C01c, C20b): left-aligned between lines (344u), 18 over and 20 under, gap 10.
  panelResult: {
    alignItems: "flex-start",
    gap: spacing.smLg,
    paddingBottom: spacing.xlSm,
    paddingTop: spacing.lgXl,
  },
  screen: {
    backgroundColor: colors.surface,
  },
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
  teamColumn: { alignSelf: "center", maxWidth: 480, width: "100%" },
});
