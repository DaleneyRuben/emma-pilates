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
  TabletColumn,
  TabletColumns,
} from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

/** C18a: her photo and name, «Editar», the plan's ring, a title and her list; 18T, beside them. */
export function ProfileLoading() {
  return (
    <LoadingState label="Cargando perfil">
      <TabletColumns
        gap={spacing.xl}
        leftWidth={300}
        stackGap={spacing.md}
        left={
          <>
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
          </>
        }
        right={
          <>
            <BoneTitle width={80} />
            <BoneList rows={3} />
          </>
        }
      />
    </LoadingState>
  );
}

/** C22a: the photo, the three fields and the button; one line between blocks. */
export function EditProfileLoading() {
  return (
    <LoadingState label="Cargando perfil">
      <TabletColumn gap={spacing.md} width={560}>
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
      </TabletColumn>
    </LoadingState>
  );
}

/** C24a: the lead, the four consequences and the confirmation, one line between them. */
export function CloseAccountLoading() {
  return (
    <LoadingState label="Cargando">
      {/* 24T: the consequences and the confirmation side by side. */}
      <TabletColumns
        stackGap={spacing.md}
        left={
          <>
            <BoneCard style={styles.lead}>
              <Bone height={16} width="86%" />
              <Bone height={16} width="54%" />
            </BoneCard>
            <BoneCard style={styles.consequences}>
              {[0, 1, 2, 3].map((index) => (
                <BoneDiscRow
                  disc={32}
                  key={index}
                  lines={[
                    ["92%", 13],
                    ["60%", 13],
                  ]}
                />
              ))}
            </BoneCard>
          </>
        }
        right={
          <BoneCard style={styles.confirm}>
            <Bone height={12} width="100%" />
            <Bone height={12} width="80%" />
            <View style={styles.confirmation}>
              <BoneField labelWidth={130} />
            </View>
          </BoneCard>
        }
      />
    </LoadingState>
  );
}

const styles = StyleSheet.create({
  confirm: { gap: spacing.sm, paddingVertical: spacing.lg },
  confirmation: { marginTop: spacing.smLg },
  consequences: {
    gap: spacing.lgXl,
    paddingVertical: spacing.mdLg,
  },
  lead: { gap: spacing.sm, paddingVertical: spacing.lg },
  fields: { gap: spacing.lg, paddingVertical: spacing.lg },
  photo: {
    alignItems: "center",
    gap: spacing.lg,
    paddingVertical: spacing.xlSm,
  },
  identity: { marginTop: spacing.xs },
  plan: { paddingVertical: spacing.mdLg },
});
