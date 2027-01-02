import type { BranchDirectoryDto } from "@pilates/api-contracts";
import {
  colors,
  Glyph,
  OutlinedButton,
  PrimaryButton,
  spacing,
  surfaces,
  Text,
} from "@pilates/mobile-core";
import { StyleSheet, useWindowDimensions, View } from "react-native";

import { openLink, whatsappUrl } from "./studio-links";

const whatsappLabel = (label: string | null, compact: boolean) =>
  compact ? "WhatsApp" : label === null ? "Escríbenos por WhatsApp" : `WhatsApp · ${label}`;

/**
 * One Branch on «El estudio» (follow-up 332): its name and address, then
 * «Cómo llegar» and a WhatsApp action per number. Alone (M2) the actions run
 * full width on the ground (344u); among several Branches (M3) each is a
 * closed card and they sit side by side.
 */
export function BranchCard({
  branch,
  compact = false,
}: {
  branch: BranchDirectoryDto;
  compact?: boolean;
}) {
  const { fontScale, width } = useWindowDimensions();
  // «WhatsApp» would break in half a card.
  const narrow = width / fontScale < 280;
  const directions =
    branch.mapsUrl === null ? null : (
      <PrimaryButton
        icon="pin"
        label="Cómo llegar"
        onPress={() => openLink(branch.mapsUrl as string)}
        tight={compact && !narrow && "narrow"}
      />
    );
  const chats = branch.whatsappNumbers.map((number) => (
    <OutlinedButton
      bare
      icon="chat"
      key={number.phone}
      tight={compact}
      label={whatsappLabel(number.label, compact && branch.whatsappNumbers.length === 1)}
      onPress={() => openLink(whatsappUrl(number.phone))}
    />
  ));

  return (
    <View style={compact ? styles.compactCard : styles.alone} testID={`branch-${branch.id}`}>
      <View style={styles.identity}>
        <View style={styles.disc} testID="branch-disc">
          <Glyph color={colors.text} name="pin" size={20} strokeWidth={1.7} />
        </View>
        <View style={styles.names}>
          <Text variant="titulo-seccion">{branch.name}</Text>
          <Text variant="compacto">{branch.address}</Text>
        </View>
      </View>
      {compact && chats.length <= 1 && !narrow ? (
        <View style={styles.pair}>
          {directions === null ? null : <View style={styles.half}>{directions}</View>}
          {chats.length === 0 ? null : <View style={styles.half}>{chats}</View>}
        </View>
      ) : (
        <>
          {directions}
          {chats}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  alone: { ...surfaces.controls, gap: spacing.md },
  compactCard: { ...surfaces.outlined, gap: spacing.smLg, padding: spacing.mdLg },
  disc: {
    alignItems: "center",
    backgroundColor: colors.secondaryTint,
    borderRadius: 20,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  half: { flex: 1 },
  identity: { alignItems: "flex-start", flexDirection: "row", gap: spacing.smLg },
  names: { flex: 1, gap: 3 },
  pair: { flexDirection: "row", gap: spacing.sm },
});
