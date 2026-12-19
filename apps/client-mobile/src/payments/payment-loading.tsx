import {
  Bone,
  BoneButton,
  BoneCard,
  BoneDiscRow,
  BoneList,
  BoneMainCard,
  BoneTitle,
  LoadingState,
  radii,
  spacing,
  colors,
} from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

/** The QR's place on the transfer card (C10l, C10q): a 108 square in rosa 200. */
export function QrBone({ testID }: { testID?: string }) {
  return <Bone height={108} radius={radii.cell} testID={testID} width={108} />;
}

/** C10l: the payment's card, the studio's QR, the receipt and invoice rows, the button. */
export function PaymentLoading() {
  return (
    <LoadingState label="Cargando pago">
      <BoneMainCard height={118} />
      <BoneTitle width={230} />
      <BoneCard style={styles.qrCard}>
        <QrBone testID="payment-loading-qr" />
        <View style={styles.qrLines}>
          <Bone height={12} width="100%" />
          <Bone height={12} width="86%" />
          <Bone height={12} width="54%" />
        </View>
      </BoneCard>
      <BoneTitle width={200} />
      <BoneList
        row={() => (
          <BoneDiscRow
            disc={36}
            lines={[
              ["48%", 14],
              ["62%", 12],
            ]}
            style={styles.discRow}
          />
        )}
        rows={2}
      />
      <BoneButton />
    </LoadingState>
  );
}

/** C11a: the result's disc and title, its two cards and the button. */
export function PaymentStatusLoading() {
  return (
    <LoadingState label="Cargando pago">
      <View style={styles.disc} testID="payment-status-loading-disc">
        <Bone height={56} radius={28} width={56} />
      </View>
      <Bone height={30} radius={10} width={250} />
      {[96, 92].map((height) => (
        <Bone
          height={height}
          key={height}
          radius={radii.card}
          testID="payment-status-loading-card"
          width="100%"
        />
      ))}
      <BoneButton />
    </LoadingState>
  );
}

/** C16l: the code's card, how it works, and the list of who she invited. */
export function InviteLoading() {
  return (
    <LoadingState label="Cargando invitaciones">
      <View style={styles.hero} testID="invite-loading-hero">
        <Bone height={12} radius={6} tone="100" width={80} />
        <Bone height={34} tone="100" width={170} />
        <Bone height={52} radius={radii.button} tone="100" width="100%" />
        <View style={styles.centered}>
          <Bone height={14} radius={7} tone="100" width={110} />
        </View>
      </View>
      <BoneTitle width={150} />
      <BoneCard style={styles.how}>
        <Bone height={14} width="70%" />
        <Bone height={14} width="80%" />
        <Bone height={14} width="88%" />
        <Bone height={12} width="62%" />
      </BoneCard>
      <BoneTitle width={130} />
      <BoneList rows={1} />
    </LoadingState>
  );
}

const styles = StyleSheet.create({
  centered: { alignItems: "center" },
  hero: {
    backgroundColor: colors.skeleton,
    borderRadius: radii.hero,
    gap: spacing.mdLg,
    height: 218,
    padding: spacing.xlSm,
  },
  how: { gap: spacing.smLg, padding: spacing.lg },
  disc: { marginTop: spacing.sm },
  discRow: { paddingHorizontal: spacing.mdLg, paddingVertical: spacing.sm },
  qrCard: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.mdLg,
    padding: spacing.mdLg,
  },
  qrLines: { flex: 1, gap: 9 },
});
