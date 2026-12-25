import {
  colors,
  Glyph,
  type GlyphName,
  joinedCard,
  PrimaryButton,
  spacing,
  surfaces,
  Text,
} from "@pilates/mobile-core";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

/**
 * A line icon, a title and one line between two lines (E-C10a, E-C12 «Cuenta
 * pendiente de activación»). With its `action` it is a closed card (E-C10 «Sin
 * plan activo»); with `fields` in it, it has no lines (E-C12d), as 344u asks.
 * As the boards draw them (follow-up 285): a row-like card has a `titulo-fila`
 * title over a `secundario` line; `display` («Sin plan activo», the card that
 * stands in for the plan) has a `titulo-seccion` title over a `cuerpo` note.
 */
export function StateCard({
  action,
  children,
  display = false,
  fields = false,
  icon,
  joined = false,
  note,
  testID,
  title,
  trailing,
}: {
  action?: { label: string; onPress: () => void; testID?: string };
  children?: ReactNode;
  display?: boolean;
  /** Its children are a field and its buttons. */
  fields?: boolean;
  icon: GlyphName;
  /** Right under another block of rows: one line between the two (344u). */
  joined?: boolean;
  note?: string;
  testID?: string;
  title: string;
  trailing?: ReactNode;
}) {
  return (
    <View
      style={[
        styles.card,
        display && styles.displayCard,
        action !== undefined && styles.closed,
        fields && styles.fields,
        joined && joinedCard(),
      ]}
      testID={testID}
    >
      <View style={styles.row}>
        <View style={[styles.disc, display && styles.displayDisc]}>
          <Glyph color={colors.text} name={icon} size={22} strokeWidth={1.6} />
        </View>
        <View style={styles.body}>
          <Text variant={display ? "titulo-seccion" : "titulo-fila"}>{title}</Text>
          {note === undefined ? null : (
            <Text variant={display ? "cuerpo" : "secundario"}>{note}</Text>
          )}
        </View>
        {trailing}
      </View>
      {children}
      {action === undefined ? null : <PrimaryButton {...action} />}
    </View>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, gap: spacing.xs },
  card: { ...surfaces.card, gap: spacing.md, paddingVertical: spacing.lg },
  closed: { ...surfaces.outlined, paddingHorizontal: spacing.lgXl },
  // FIX-089: the icon stands alone, with no tinted disc behind it.
  disc: { alignItems: "center", paddingTop: 1, width: 24 },
  displayCard: { gap: spacing.mdLg, paddingVertical: spacing.lgXl },
  displayDisc: { paddingTop: spacing.xs },
  fields: { ...surfaces.controls, borderBottomWidth: 0, borderTopWidth: 0, paddingBottom: 0 },
  row: { alignItems: "flex-start", flexDirection: "row", gap: spacing.md },
});
