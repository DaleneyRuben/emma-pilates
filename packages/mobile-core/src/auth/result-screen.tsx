import { StyleSheet, useWindowDimensions, View } from "react-native";

import { FormScrollView } from "../ui/form-scroll-view";
import { OutlinedButton } from "../ui/outlined-button";
import { PrimaryButton } from "../ui/primary-button";
import { Screen } from "../ui/screen";
import { ScreenHeader } from "../ui/screen-header";
import { useIsTablet } from "../ui/tablet-layout";
import { Text } from "../ui/text";
import { TextButton } from "../ui/text-button";
import { colors, spacing } from "../ui/tokens";
import { type AuthTopBar, TabletAuthScreen } from "./auth-tablet-sheet";
import { BrandLogoImage } from "./brand-logo-image";
import { OutcomeDisc, type OutcomeDiscProps } from "./outcome-disc";

type Action = { label: string; onPress: () => void };

/** The branch covers a phone's last 92 points: a narrow phone's logo ends before it. */
const branchRoom = 92;

/**
 * What an access link or request ended in, alike in both apps (follow-up 385):
 * the logo, a disc, the title and its words, all centred, on the ground (C21b,
 * C01k, C26, E-A07) or in a tablet's sheet (21Tb, E-A10T). Under a way back
 * (C20b, E-A05) the page's title stays at the start and there is no logo.
 */
export function ResultScreen({
  disc,
  note,
  primary,
  second,
  secondAs = "link",
  smallNote,
  title,
  topBar,
}: {
  disc: OutcomeDiscProps;
  note?: string;
  /** Left out while there is nothing to do yet (C01k0, C26b). */
  primary?: Action;
  second?: Action;
  /** «button» draws the second action outlined (C01k2). */
  secondAs?: "button" | "link";
  smallNote?: string;
  title: string;
  topBar?: AuthTopBar;
}) {
  const tablet = useIsTablet();
  const { width } = useWindowDimensions();
  const words = (
    <>
      <OutcomeDisc {...disc} surface={tablet ? "card" : "result"} />
      <Text
        accessibilityRole="header"
        style={[styles.centred, !tablet && topBar === undefined && styles.title]}
        variant={topBar === undefined ? "titulo-pagina" : "titulo-seccion"}
      >
        {title}
      </Text>
      {note === undefined ? null : (
        <Text style={styles.centred} variant="cuerpo">
          {note}
        </Text>
      )}
      {smallNote === undefined ? null : (
        <Text style={styles.centred} variant="secundario">
          {smallNote}
        </Text>
      )}
    </>
  );
  const actions =
    primary === undefined ? undefined : (
      <View style={styles.actions} testID="auth-actions">
        <PrimaryButton {...primary} />
        {second === undefined ? null : secondAs === "button" ? (
          <OutlinedButton {...second} />
        ) : (
          <TextButton {...second} style={styles.link} />
        )}
      </View>
    );

  if (tablet) {
    return (
      <TabletAuthScreen actions={actions} topBar={topBar}>
        {words}
      </TabletAuthScreen>
    );
  }
  return (
    <Screen decoration={topBar === undefined ? "rama" : "none"} style={styles.screen}>
      <FormScrollView band contentContainerStyle={styles.content}>
        {topBar === undefined ? (
          <BrandLogoImage style={styles.logo} width={Math.min(180, width - 2 * branchRoom)} />
        ) : (
          <ScreenHeader {...topBar} />
        )}
        <View
          style={[styles.result, topBar !== undefined && styles.underTopBar]}
          testID="auth-result"
        >
          {words}
        </View>
        {actions}
      </FormScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { gap: spacing.sm, marginTop: spacing.xs },
  centred: { textAlign: "center" },
  // A phone-width column, centred on a wide phone instead of stretched.
  content: {
    alignSelf: "center",
    flexGrow: 1,
    gap: spacing.md,
    maxWidth: 480,
    paddingBottom: spacing.xxl,
    width: "100%",
  },
  link: { alignSelf: "center" },
  // C21b: `width:180px;align-self:center;margin:52px 0 26px`, 16 of them the screen's padding.
  logo: { alignSelf: "center", marginBottom: 26, marginTop: 36 },
  result: { alignItems: "center", gap: spacing.md, paddingBottom: 14, paddingTop: spacing.lgXl },
  screen: { backgroundColor: colors.surface },
  title: { marginTop: spacing.xs },
  // E-A05: 24 over the disc and 8 under the words.
  underTopBar: { paddingBottom: spacing.sm, paddingTop: spacing.xl },
});
