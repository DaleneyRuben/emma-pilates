import {
  Bone,
  BoneCard,
  BoneDiscRow,
  BoneList,
  BoneTitle,
  LoadingState,
  spacing,
} from "@pilates/mobile-core";
import { StyleSheet } from "react-native";

/** C18a: her photo and name, «Editar», the plan's ring, a title and her list. */
export function ProfileLoading() {
  return (
    <LoadingState label="Cargando perfil">
      <BoneDiscRow
        disc={68}
        gap={spacing.mdLg}
        lines={[
          ["58%", 18],
          ["70%", 12],
          ["48%", 12],
        ]}
        linesGap={spacing.sm}
        style={styles.identity}
      />
      <Bone height={44} radius={22} testID="profile-loading-edit" width={96} />
      <BoneCard style={styles.plan}>
        <BoneDiscRow
          disc={72}
          gap={spacing.mdLg}
          lines={[
            ["34%", 12],
            ["62%", 16],
            ["44%", 12],
          ]}
          linesGap={spacing.sm}
        />
      </BoneCard>
      <BoneTitle width={80} />
      <BoneList rows={3} />
    </LoadingState>
  );
}

const styles = StyleSheet.create({
  identity: { marginTop: spacing.xs },
  plan: { padding: spacing.mdLg },
});
