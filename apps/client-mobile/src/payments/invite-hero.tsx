import { illustrations, Text } from "@pilates/mobile-core";
import { Image, StyleSheet, View } from "react-native";

import type { InviteLayout } from "./invite-layout";

/** The two friends, behind the back control. */
export function InviteDrawing({ layout }: { layout: InviteLayout }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
    >
      <Image
        source={illustrations.inviteFriend}
        style={[styles.piece, layout.friends]}
        testID="invite-friends"
      />
    </View>
  );
}

const title = ["Gana una clase", "por cada amiga"] as const;

/** What she wins and when, under the friends. */
export function InviteTitle({ layout }: { layout: InviteLayout }) {
  return (
    <View
      style={{
        gap: layout.gaps.subtitle,
        marginBottom: layout.gaps.code,
        paddingTop: layout.friends.top + layout.friends.height + layout.gaps.title,
      }}
    >
      <Text
        accessibilityLabel={title.join(" ")}
        accessibilityRole="header"
        maxFontSizeMultiplier={1.2}
        style={styles.centered}
        variant={layout.title}
      >
        {title.join(layout.oneLineTitle ? " " : "\n")}
      </Text>
      <Text style={styles.centered} variant="cuerpo">
        Cuando compre su primer plan.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  centered: { textAlign: "center" },
  piece: { position: "absolute" },
});
