import { useGetCurrentClientHome } from "@pilates/api-contracts";
import { colors, Glyph, type GlyphName, spacing, surfaces, Text } from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

import { useClientFetcher } from "../client-fetcher";
import { firstClassTips } from "../studio/studio-rules";

/** M14: her first class is the home summary's, booked under this id. */
export function useIsFirstBooking(bookingId: string | undefined): boolean {
  const home = useGetCurrentClientHome({
    fetcher: useClientFetcher(),
    query: { enabled: bookingId !== undefined },
  });
  return (
    bookingId !== undefined &&
    home.data?.status === 200 &&
    home.data.data.firstClass?.bookingId === bookingId
  );
}

function Tip({ icon, text }: { icon: GlyphName; text: string }) {
  return (
    <View style={styles.tip}>
      <Glyph color={colors.text} name={icon} size={18} strokeWidth={1.7} />
      <Text style={styles.tipText} variant="compacto">
        {text}
      </Text>
    </View>
  );
}

/**
 * C04z3 (M14): «Tu primera clase» on the detail of her first booking, and under
 * that class in Mis reservas until it happens (owner, 2026-12-26): the socks
 * and the arrival time, and «Cómo funciona el estudio» when that screen can be
 * opened.
 */
export function FirstClassCard({ onOpenGuide }: { onOpenGuide?: () => void }) {
  return (
    <View style={styles.card} testID="session-first-class">
      <Text accessibilityRole="header" variant="titulo-fila">
        Tu primera clase
      </Text>
      <Tip icon={firstClassTips.socks.icon} text={firstClassTips.socks.sentence} />
      <Tip icon={firstClassTips.arrive.icon} text={firstClassTips.arrive.sentence} />
      {onOpenGuide === undefined ? null : (
        <Pressable
          accessibilityRole="link"
          hitSlop={spacing.sm}
          onPress={onOpenGuide}
          style={styles.link}
          testID="session-first-class-guide"
        >
          <Text variant="enlace-secundario">Cómo funciona el estudio</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // C04z3 (344u): a closed card, padded 12/14, 8 apart.
  card: {
    ...surfaces.outlined,
    gap: spacing.sm,
    paddingHorizontal: spacing.mdLg,
    paddingVertical: spacing.md,
  },
  link: { alignSelf: "flex-start" },
  tip: { alignItems: "center", flexDirection: "row", gap: spacing.sm },
  tipText: { flexShrink: 1 },
});
