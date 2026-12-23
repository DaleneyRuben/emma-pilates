import type { ContactAlertItemDto } from "@pilates/api-contracts";
import {
  Chevron,
  ClientFace,
  colors,
  FormSheet,
  Glyph,
  OutlinedButton,
  PrimaryButton,
  spacing,
  Text,
} from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

import { useStaffFetcher } from "../staff-fetcher";
import { PersonRow } from "../ui/person-row";
import type { ContactTarget } from "./contact-logging";
import {
  callHref,
  contactRowLine,
  contactUnreachable,
  contactWhatsAppHref,
} from "./contact-list-copy";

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
  const button = { icon: "whatsapp" as const, label: "WhatsApp", onPress: () => onReach(whatsApp) };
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
        <Glyph color={colors.primary} name="handset" size={22} strokeWidth={1.8} />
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
        <Text variant="titulo-bloque">{name}</Text>
        <Text variant="cuerpo">{detail}</Text>
      </View>
      <Chevron flush tone="quiet" />
    </Pressable>
  );
}

/**
 * E-K02 / K03 / K03a, the Para contactar sheet: her name and reason (›
 * opens her ficha), then WhatsApp and the phone, or why there is none with
 * «Anotar contacto» (OQ-19 a). With a phone there is no «Anotar contacto»:
 * K08 offers it when she comes back.
 */
export function ContactSheet({
  item,
  onClose,
  onLog,
  onOpenFile,
  onReach,
}: {
  item: ContactAlertItemDto | null;
  onClose: () => void;
  onLog: (target: ContactTarget) => void;
  onOpenFile: (item: ContactAlertItemDto) => void;
  onReach: (target: ContactTarget, href: string) => void;
}) {
  if (item === null) return null;
  const target = { clientId: item.clientId, name: item.name, phone: item.phone };
  const whatsApp = contactWhatsAppHref(item.phone);
  const unreachable = contactUnreachable(item.phone);
  return (
    <FormSheet onClose={onClose} testID="contact-sheet" visible>
      <ContactSheetHeader
        detail={contactRowLine(item)}
        name={item.name}
        onOpenFile={() => onOpenFile(item)}
      />
      {whatsApp !== null ? (
        <ContactActions
          name={item.name}
          onReach={(href) => onReach(target, href)}
          whatsApp={whatsApp}
        />
      ) : (
        <>
          {unreachable?.kind === "incomplete" ? (
            <Text variant="cuerpo">{unreachable.line}</Text>
          ) : (
            <View style={styles.noPhone}>
              <Text variant="secundario">Sin teléfono</Text>
              <Text variant="cuerpo">Háblale en el estudio.</Text>
            </View>
          )}
          <OutlinedButton label="Anotar contacto" onPress={() => onLog(target)} />
        </>
      )}
    </FormSheet>
  );
}

const styles = StyleSheet.create({
  actions: { alignItems: "center", flexDirection: "row", gap: spacing.md },
  // E-K02 `boton-icono`: a 52 pt white disc with the 600 outline.
  call: {
    alignItems: "center",
    backgroundColor: colors.card,
    borderColor: colors.primary,
    borderRadius: 26,
    borderWidth: 1.5,
    height: 52,
    justifyContent: "center",
    width: 52,
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    minHeight: 44,
    paddingRight: 40,
  },
  headerText: { flex: 1, gap: spacing.xs },
  noPhone: { gap: spacing.xs },
  pressed: { opacity: 0.7 },
  wide: { flex: 1 },
});
