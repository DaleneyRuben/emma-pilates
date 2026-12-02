import { StyleSheet, View } from "react-native";

import { BoneFacts, BoneForm, BoneList, BoneMainCard } from "./skeleton";
import { spacing } from "./tokens";

/** The shapes a screen can load in; each area gives its screens the board's own. */
export type LoadingShape = "detail" | "form" | "list" | "main-card-list";

/**
 * A screen's first load (owner decision 9, 2026-12-01): the shape of the
 * screen in rosa tones, announced as progress with the screen's Spanish
 * label. The studio's logo appears only when the app opens (`launch-splash`).
 */
export function LoadingState({ label, shape = "list" }: { label: string; shape?: LoadingShape }) {
  return (
    <View accessibilityLabel={label} accessibilityRole="progressbar" accessible style={styles.area}>
      {shape === "list" ? <BoneList /> : null}
      {shape === "main-card-list" ? (
        <>
          <BoneMainCard />
          <BoneList rows={3} />
        </>
      ) : null}
      {shape === "form" ? <BoneForm /> : null}
      {shape === "detail" ? (
        <>
          <BoneMainCard />
          <BoneFacts />
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  area: { alignSelf: "stretch", flex: 1, gap: spacing.md },
});
