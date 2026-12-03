import {
  Bone,
  BoneButton,
  BoneCard,
  BoneDiscRow,
  BoneField,
  BoneList,
  BoneTitle,
  LoadingState,
  spacing,
} from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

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

/** C22a: the photo card, the three fields in a card and the button, 12 apart. */
export function EditProfileLoading() {
  return (
    <LoadingState label="Cargando perfil">
      <View style={styles.form}>
        <BoneCard style={styles.photo}>
          <Bone height={96} radius={48} testID="edit-profile-loading-photo" width={96} />
          <Bone height={16} width={200} />
        </BoneCard>
        <BoneCard style={styles.fields}>
          {[0, 1, 2].map((index) => (
            <BoneField key={index} />
          ))}
        </BoneCard>
        <BoneButton />
      </View>
    </LoadingState>
  );
}

const styles = StyleSheet.create({
  fields: { gap: spacing.lg, padding: spacing.lg },
  form: { gap: spacing.md },
  photo: {
    alignItems: "center",
    gap: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xlSm,
  },
  identity: { marginTop: spacing.xs },
  plan: { padding: spacing.mdLg },
});
