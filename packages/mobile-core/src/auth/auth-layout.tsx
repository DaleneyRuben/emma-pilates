import type { PropsWithChildren, ReactNode } from "react";
import { Image, StyleSheet, View } from "react-native";

import logo from "../../assets/emma-logo.png";

import { FooterPanel, footerEdges, footerScreen } from "../ui/footer-panel";
import { FormScrollView } from "../ui/form-scroll-view";
import type { OutcomeBadgeProps } from "../ui/outcome-badge";
import { Screen } from "../ui/screen";
import { ScreenHeader } from "../ui/screen-header";
import { Text } from "../ui/text";
import { colors, radii, shadows, spacing, surfaces } from "../ui/tokens";
import { useWideScreen } from "../ui/tablet-layout";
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

// The logo is 1312 × 565 (the owner's file), as on the sign-in.
const logoAspect = 565 / 1312;
const brandLogoWidth = 132;

/** Redesign C21, C26: the client's link pages open with the logo, small and at the start. */
function BrandLogo() {
  return (
    <Image
      accessibilityLabel="Emma Pilates Studio"
      accessibilityRole="image"
      accessible
      resizeMode="contain"
      source={logo}
      style={styles.brandLogo}
    />
  );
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
  revealEndWithKeyboard = false,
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
  /** Overrides the kit's `deco` rule, for a board that draws no branch (C26b–e). */
  decoration?: "none" | "rama";
  /** A small uppercase line over the title, such as «Activar cuenta». */
  eyebrow?: string;
  /** A fixed white panel at the bottom, such as «Crear cuenta». */
  footer?: ReactNode;
  /** Scroll to the end above the keyboard, while the last field has it (C01b3). */
  revealEndWithKeyboard?: boolean;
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
  // E-A06–E-A10: a staff link page (the branded staff pages) is the sign-in's frame.
  if (staff && brand) {
    return (
      <StaffAccessSheet actions={actions} badge={badge} eyebrow={eyebrow} title={title}>
        {children}
      </StaffAccessSheet>
    );
  }
  if (wide && !staff && !teamAccess) {
    return (
      <TabletAuthScreen
        actions={actions}
        badge={badge}
        eyebrow={eyebrow}
        footer={footer}
        revealEndWithKeyboard={revealEndWithKeyboard}
        revealTopOn={revealTopOn}
        title={title}
        topBar={topBar}
      >
        {children}
      </TabletAuthScreen>
    );
  }
  const outcomeOnBand = badge !== undefined && !staff && topBar === undefined;
  const outcomeInCard = badge !== undefined && staff;
  const outcomeOnScreen = badge !== undefined && !staff && topBar !== undefined;
  // Audit SA-02 (E-A05–A10): the staff outcome's title is a 24 pt serif line.
  const outcomeTitle = (
    <Text style={authStyles.centered} variant="titulo-seccion">
      {title}
    </Text>
  );

  return (
    <Screen
      // Kit `deco` (audit row 19): the branch only on a page with no way back,
      // no brand and a short title; a form or a pushed page leaves it out.
      decoration={
        decoration ??
        (topBar === undefined && !brand && (title?.length ?? 0) <= 18 ? "rama" : "none")
      }
      edges={footer === undefined ? undefined : footerEdges}
      style={[styles.screen, footer !== undefined && footerScreen]}
    >
      <FormScrollView
        band
        // E-A04T: the team's header runs full width; only the form is the 480 column.
        contentContainerStyle={[styles.content, teamAccess && styles.contentFull]}
        footer={footer === undefined ? undefined : <FooterPanel>{footer}</FooterPanel>}
        revealEndWithKeyboard={revealEndWithKeyboard}
        revealTopOn={revealTopOn}
      >
        {topBar === undefined ? (
          <ScreenHeader>
            <View style={styles.bandBody}>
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
            (outcomeOnBand || outcomeOnScreen) && styles.panelResult,
            teamAccess && styles.teamColumn,
          ]}
          testID={bare ? "authentication-bare" : "authentication-panel"}
        >
          {teamAccess && topBar !== undefined ? <TeamAccessBadge start /> : null}
          {outcomeInCard ? <OutcomeDisc {...badge} surface="result" /> : null}
          {/* Audit (C01c, C20b, kit `resultado`): the client outcome is a
              left-aligned card, the disc first; under a titled bar its title
              follows in titulo-bloque. */}
          {outcomeOnBand || outcomeOnScreen ? <OutcomeDisc {...badge} surface="result" /> : null}
          {outcomeOnScreen ? <Text variant="titulo-bloque">{title}</Text> : null}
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
  actions: { gap: spacing.md },
  barePanel: { gap: spacing.mdLg, marginTop: spacing.xs },
  bandBody: { gap: spacing.md, paddingBottom: spacing.xs, paddingTop: spacing.xl },
  // C21: `width:132px;align-self:flex-start;margin:-6px 0 2px -6px`.
  brandLogo: {
    alignSelf: "flex-start",
    height: Math.round(brandLogoWidth * logoAspect),
    marginBottom: 2,
    marginLeft: -6,
    marginTop: -6,
    width: brandLogoWidth,
  },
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
    padding: spacing.xlSm,
  },
  panelOutcome: {
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.xlSm,
    paddingVertical: spacing.xxl - spacing.xs,
  },
  // Kit `resultado` (C01c, C20b): left-aligned, 18/18/20, gap 10.
  panelResult: {
    alignItems: "flex-start",
    gap: spacing.smLg,
    paddingBottom: spacing.xlSm,
    paddingHorizontal: spacing.lgXl,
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
