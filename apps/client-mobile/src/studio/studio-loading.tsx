import {
  Bone,
  BoneButton,
  BoneDiscRow,
  BoneList,
  BoneTitle,
  LoadingState,
  spacing,
} from "@pilates/mobile-core";
import { StyleSheet } from "react-native";

/** «El estudio»: its name and address, the two actions, then the first class's tips. */
export function StudioLoading() {
  return (
    <LoadingState label="Cargando el estudio">
      <BoneDiscRow
        disc={40}
        lines={[
          ["44%", 16],
          ["78%", 12],
        ]}
      />
      <BoneButton />
      <BoneButton />
      <BoneTitle width={150} />
      <BoneList
        inset={36 + spacing.md}
        row={() => (
          <BoneDiscRow
            disc={36}
            lines={[
              ["46%", 14],
              ["82%", 12],
            ]}
            style={styles.row}
          />
        )}
        rows={3}
      />
      <Bone height={16} width={190} />
    </LoadingState>
  );
}

const styles = StyleSheet.create({ row: { paddingVertical: spacing.md } });
