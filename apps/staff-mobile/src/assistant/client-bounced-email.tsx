import { useGetClientEmailDelivery } from "@pilates/api-contracts";
import { colors, Glyph, spacing, Text } from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { useStaffFetcher } from "../staff-fetcher";

/**
 * V09-6 (E-C08g, E-C08gT): emails to her address bounce. Her account is
 * active, so only she can change it, in her app; a pending one has its own
 * card. Unread, it says nothing: the rest of her file does not depend on it.
 */
export function ClientBouncedEmail({ clientId }: { clientId: string }) {
  const fetcher = useStaffFetcher();
  const delivery = useGetClientEmailDelivery(clientId, {
    fetcher,
    query: { refetchOnMount: "always" },
  });
  if (delivery.data?.status !== 200 || !delivery.data.data.bounced) return null;
  return (
    <View style={styles.row} testID="client-bounced-email">
      <View style={styles.icon}>
        <Glyph color={colors.text} name="alert" size={22} strokeWidth={1.7} />
      </View>
      <View style={styles.words}>
        <Text variant="titulo-fila">El correo rebotó</Text>
        <Text variant="secundario">
          {`No llegan los correos a ${delivery.data.data.email}. Pídele que ponga otro en su app: Perfil, «Editar».`}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  icon: { paddingTop: 1 },
  row: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  words: { flex: 1, gap: spacing.xs },
});
