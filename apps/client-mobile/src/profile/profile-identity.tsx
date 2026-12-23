import { phoneWithFlag, SmallButton, spacing, surfaces, Text } from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { ClientAvatar } from "./client-avatar";

/**
 * Perfil's identity (C18, 18T): her disc, name, email and phone, then
 * «Editar». On a phone it stands on the ground beside a 68 pt disc; on a
 * tablet it is a centred white card with an 84 pt disc (audit row 14).
 */
export function ProfileIdentity({
  client,
  onEdit,
  photoUri,
  wide,
}: {
  client: { email: string; name: string; phone?: string | null };
  onEdit: () => void;
  photoUri: string | null;
  wide: boolean;
}) {
  const facts = (
    <>
      <Text variant={wide ? "titulo-seccion" : "titulo-bloque"}>{client.name}</Text>
      <Text variant={wide ? "compacto" : "secundario"}>{client.email}</Text>
      {client.phone ? (
        <Text variant={wide ? "compacto" : "secundario"}>{phoneWithFlag(client.phone)}</Text>
      ) : null}
    </>
  );
  const edit = (
    <SmallButton
      icon="pen"
      label="Editar"
      onPress={onEdit}
      style={wide ? styles.editCard : undefined}
      testID="profile-edit"
    />
  );

  if (wide) {
    return (
      <View style={styles.card} testID="profile-identity">
        <ClientAvatar name={client.name} photoUri={photoUri} size={84} />
        <View style={styles.cardFacts}>{facts}</View>
        {edit}
      </View>
    );
  }

  return (
    <>
      <View style={styles.row} testID="profile-identity">
        <ClientAvatar name={client.name} photoUri={photoUri} size={68} />
        <View style={styles.body}>{facts}</View>
      </View>
      {edit}
    </>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, gap: spacing.xxs, minWidth: 0 },
  // 18T (board 00-referencia): centred between lines, «Editar» inside.
  card: {
    ...surfaces.card,
    alignItems: "center",
    gap: spacing.xxs,
    paddingVertical: spacing.xlSm + 2,
  },
  cardFacts: { alignItems: "center", gap: spacing.xxs, marginTop: spacing.smd },
  editCard: { alignSelf: "center", marginTop: spacing.sm },
  row: { alignItems: "center", flexDirection: "row", gap: spacing.mdLg, marginTop: spacing.xs },
});
