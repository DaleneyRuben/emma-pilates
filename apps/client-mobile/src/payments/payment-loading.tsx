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
} from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

/** The QR's place while it loads (C10l, C10q): a square of its size, 108 on a card. */
export function QrBone({ size = 108, testID }: { size?: number; testID?: string }) {
  return <Bone height={size} radius={radii.cell} testID={testID} width={size} />;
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
        inset={36 + spacing.md}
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

/** C16l: the code's card, the button and the month's line, under the title that stays. */
export function InviteLoading() {
  return (
    <LoadingState label="Cargando invitaciones">
      <View style={styles.invite}>
        <Bone height={14} radius={7} width={70} />
        <Bone height={34} radius={radii.cell} testID="invite-loading-code" width={150} />
        <View style={styles.inviteButton}>
          <Bone height={56} radius={radii.button} testID="invite-loading-button" width="100%" />
        </View>
        <Bone height={14} radius={7} width={96} />
      </View>
    </LoadingState>
  );
}

const styles = StyleSheet.create({
  invite: { gap: 8 },
  inviteButton: { paddingBottom: 18, paddingTop: 8 },
  disc: { marginTop: spacing.sm },
  discRow: { paddingVertical: 14 },
  qrCard: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.mdLg,
    paddingVertical: spacing.mdLg,
  },
  qrLines: { flex: 1, gap: 9 },
});
