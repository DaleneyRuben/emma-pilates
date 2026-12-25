import { Image, StyleSheet, View } from "react-native";

import { initials } from "../account/initials";
import { Text } from "../ui/text";
import { colors } from "../ui/tokens";

/** From this diameter the initials are `destacado`; below it `pastilla`. */
const largeDisc = 44;

/**
 * FIX-041 (follow-ups 240–242): a person's circle, her photo centre-cropped
 * by it, or while she has none her two initials in bold Crema on Palo de rosa
 * (ListaC, FIX-089).
 */
export function PersonAvatar({
  name,
  onEmphasis = false,
  photoUri,
  serif = false,
  size,
}: {
  name: string;
  /** Sits on the 600 identity card (walkthrough n.º 16), so the disc turns white. */
  onEmphasis?: boolean;
  photoUri: string | null;
  /** Perfil's identity disc draws the initials in Lora 18 (audit SE-04, E-F01). */
  serif?: boolean;
  size: number;
  /** Kept for callers; palette B draws every circle the same (FIX-089). */
  tone?: "brand" | "neutral";
}) {
  const frame = { borderRadius: size / 2, height: size, width: size };
  if (photoUri !== null) {
    return (
      <Image
        accessibilityLabel={`Foto de ${name}`}
        resizeMode="cover"
        source={{ uri: photoUri }}
        style={[styles.photo, frame]}
      />
    );
  }
  return (
    <View style={[styles.initials, onEmphasis && styles.initialsLight, frame]}>
      {/* A fixed disc: the initials never scale out of it (follow-up 285). */}
      <Text
        allowFontScaling={false}
        tone="ink"
        variant={
          serif
            ? "titulo-lista"
            : size >= largeDisc
              ? "destacado"
              : size >= 30
                ? "boton-chico"
                : "pastilla"
        }
      >
        {initials(name)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  initials: {
    alignItems: "center",
    // 1.7.0 (344j): initials on #EFE1DD in Plomo, also on the main card.
    backgroundColor: colors.secondaryAccent,
    justifyContent: "center",
  },
  initialsLight: { backgroundColor: colors.secondaryAccent },
  photo: { backgroundColor: colors.secondaryAccent },
});
