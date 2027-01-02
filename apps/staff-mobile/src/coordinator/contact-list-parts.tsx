import type { ContactAlertItemDto } from "@pilates/api-contracts";
import {
  Chevron,
  ClientFace,
  colors,
  Glyph,
  OutlinedButton,
  PrimaryButton,
  spacing,
  Text,
} from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

import { useStaffFetcher } from "../staff-fetcher";
import { PersonRow, personRowLine } from "../ui/person-row";
import { callHref, contactRowLine } from "./contact-list-copy";

/** E-K01 (design principles §4): her face, her name, one reason line, a chevron. */
export function ContactRow({
  item,
  onOpen,
}: {
  item: ContactAlertItemDto;
  onOpen: (item: ContactAlertItemDto) => void;
}) {
  const fetcher = useStaffFetcher();
  const line = contactRowLine(item);
  return (
    <PersonRow
      accessibilityLabel={`${item.name}. ${line}`}
      detail={line}
      face={
        <ClientFace
          fetcher={fetcher}
          name={item.name}
          photo={item.photo}
          size={40}
          tone="neutral"
        />
      }
      name={item.name}
      onPress={() => onOpen(item)}
      testID={`contact-row-${item.clientId}`}
    />
  );
}

ContactRow.rowLine = personRowLine;

/**
 * E-K02, E-C14: solid «WhatsApp» and the round phone button beside it.
 * `look="outline"` is C10b, where «Registrar pago» is the solid action.
 */
export function ContactActions({
  look = "solid",
  name,
  onReach,
  whatsApp,
}: {
  look?: "outline" | "solid";
  name: string;
  onReach: (href: string) => void;
  whatsApp: string;
}) {
  const button = {
    // E-C14: a list has one of these per person.
    accessibilityLabel: `WhatsApp a ${name}`,
    icon: "whatsapp" as const,
    label: "WhatsApp",
    onPress: () => onReach(whatsApp),
  };
  return (
    <View style={styles.actions} testID="contact-actions">
      <View style={styles.wide}>
        {look === "solid" ? <PrimaryButton {...button} /> : <OutlinedButton {...button} />}
      </View>
      <Pressable
        accessibilityLabel={`Llamar a ${name}`}
        accessibilityRole="button"
        onPress={() => onReach(callHref(whatsApp))}
        style={({ pressed }) => [styles.call, pressed && styles.pressed]}
        testID="contact-call"
      >
        <Glyph color={colors.text} name="handset" size={22} strokeWidth={1.8} />
      </Pressable>
    </View>
  );
}

/** Her name over one line; › opens her ficha. */
export function ContactSheetHeader({
  detail,
  name,
  onOpenFile,
}: {
  detail: string;
  name: string;
  onOpenFile: () => void;
}) {
  return (
    <Pressable
      accessibilityLabel={`Ver la ficha de ${name}`}
      accessibilityRole="button"
      onPress={onOpenFile}
      style={styles.header}
    >
      <View style={styles.headerText}>
        <Text style={styles.headerName} variant="titulo-seccion">
          {name}
        </Text>
        <Text variant="cuerpo">{detail}</Text>
      </View>
      <Chevron flush tone="quiet" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  actions: { alignItems: "center", flexDirection: "row", gap: spacing.md },
  // E-K02 `boton-icono`: a 52 pt white disc with the ink outline.
  call: {
    alignItems: "center",
    backgroundColor: colors.card,
    borderColor: colors.text,
    borderRadius: 26,
    borderWidth: 1.5,
    height: 52,
    justifyContent: "center",
    width: 52,
  },
  // STA-019: the chevron ends with the sheet's content, on the line under the X.
  header: {
    alignItems: "flex-end",
    flexDirection: "row",
    gap: spacing.sm,
    minHeight: 44,
  },
  // Clear of the X.
  headerName: { paddingRight: spacing.lg },
  headerText: { flex: 1, gap: spacing.xs },
  pressed: { opacity: 0.7 },
  wide: { flex: 1 },
});
