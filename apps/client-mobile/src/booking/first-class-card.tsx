import { useGetCurrentClientHome } from "@pilates/api-contracts";
import { colors, Glyph, type GlyphName, rosa, spacing, surfaces, Text } from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

import { useClientFetcher } from "../client-fetcher";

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
 * C04z3 (M14): «Tu primera clase» on the detail of her first booking, the
 * socks and the arrival time, and «Cómo funciona el estudio» when that
 * screen can be opened.
 */
export function FirstClassCard({ onOpenGuide }: { onOpenGuide?: () => void }) {
  return (
    <View style={styles.card} testID="session-first-class">
      <Text accessibilityRole="header" variant="titulo-fila">
        Tu primera clase
      </Text>
      <Tip icon="sock" text="Trae medias antideslizantes: son obligatorias." />
      <Tip icon="walk" text="Llega 5 a 10 min antes. Hay 10 min de tolerancia." />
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
  // C04z3: the white card outlined 1.5 in 400, padded 12/14, 8 apart.
  card: {
    ...surfaces.card,
    borderColor: rosa[400],
    borderWidth: 1.5,
    gap: spacing.sm,
    paddingHorizontal: spacing.mdLg,
    paddingVertical: spacing.md,
  },
  link: { alignSelf: "flex-start" },
  tip: { alignItems: "center", flexDirection: "row", gap: spacing.sm },
  tipText: { flexShrink: 1 },
});
