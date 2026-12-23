import { useGetCurrentClientProfile } from "@pilates/api-contracts";
import {
  colors,
  Glyph,
  OutlinedButton,
  PrimaryButton,
  shadows,
  spacing,
  TabletColumn,
  Text,
} from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { useClientFetcher } from "../client-fetcher";
import { openLink, whatsappUrl } from "../studio/studio-links";
import { useStudioPhone } from "../studio/use-studio-phone";

/** She may have paid or not: it only says what the app knows. */
const endedMessage = (name: string | null) =>
  `Hola${name === null ? "" : `, soy ${name}`}. Se terminó el plazo de mi compra en la app y no envié mi comprobante.`;

/** I2-vencida: an ended purchase is not opened again; reception sorts out who already paid. */
export function PurchaseEnded({
  onChoose,
  onStudio,
}: {
  onChoose: () => void;
  /** «El estudio», where every number is. */
  onStudio: () => void;
}) {
  const fetcher = useClientFetcher();
  const profile = useGetCurrentClientProfile({ fetcher });
  const phone = useStudioPhone();
  const name = profile.data?.status === 200 ? profile.data.data.name : null;
  return (
    <TabletColumn width={480}>
      <View accessibilityLiveRegion="polite" style={styles.block} testID="purchase-ended">
        <View style={styles.disc}>
          <Glyph color={colors.text} name="alert" size={30} strokeWidth={1.7} />
        </View>
        <Text style={styles.centred} variant="cuerpo">
          Se terminó el plazo para enviar tu comprobante.
        </Text>
        <Text style={styles.centred} variant="cuerpo">
          Si ya pagaste, escríbenos y lo resolvemos.
        </Text>
        <View style={styles.actions}>
          <PrimaryButton label="Elegir un plan" onPress={onChoose} />
          <OutlinedButton
            icon="chat"
            label="Escríbenos por WhatsApp"
            onPress={() =>
              phone === undefined ? onStudio() : openLink(whatsappUrl(phone, endedMessage(name)))
            }
          />
        </View>
      </View>
    </TabletColumn>
  );
}

const styles = StyleSheet.create({
  actions: { alignSelf: "stretch", gap: spacing.sm, marginTop: spacing.sm },
  block: {
    alignItems: "center",
    gap: spacing.smLg,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xl,
  },
  centred: { textAlign: "center" },
  disc: {
    ...shadows.card,
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: 32,
    height: 64,
    justifyContent: "center",
    width: 64,
  },
});
