import type { PropsWithChildren } from "react";
import { StyleSheet, View } from "react-native";

import { FormSheet } from "./form-sheet";
import type { GlyphName } from "./glyph";
import { OutlinedButton } from "./outlined-button";
import { PrimaryButton } from "./primary-button";
import { SheetHeading } from "./sheet-header";
import { SheetLeadDisc } from "./sheet-pieces";
import { Text } from "./text";
import { spacing } from "./tokens";
type ConfirmationSheetProps = PropsWithChildren<{
  visible: boolean;
  title: string;
  /** The line under the title (and any children) that says what confirming does;
   * left out when the children already say it as rows (C05c). */
  note?: string;
  confirmLabel: string;
  confirmTestID?: string;
  /** The action waits for something, said under it (C17e: complete the NIT or CI). */
  confirmDisabledReason?: string;
  onConfirm: () => void;
  /** The X, the scrim, a swipe down and Android back (design principles §2). */
  onDismiss: () => void;
  /** The confirming request is in flight: the button spins, nothing else reacts. */
  busy?: boolean;
  /** «destructive» fills the action in Error (follow-up 226); «primary» in Palo de rosa (S24);
   * «destructivo» in Destructivo, for «Cerrar sesión» (follow-up 292). */
  tone?: "destructive" | "destructivo" | "primary";
  /** An outlined second action under the main one (S28's «Marcar contactada»). */
  secondaryAction?: { label: string; onPress: () => void; busy?: boolean };
  testID?: string;
  /** A 56 pt lead disc above a centred title and note (C01b8's gift). */
  icon?: GlyphName;
}>;

/**
 * The confirmation sheet of both apps (design principles §2): the question as
 * the title beside the X, the lines that add a fact, and the one action,
 * outlined in Destructivo for an ending action or solid for a positive one.
 * It closes on the X, the scrim, a swipe down or Android back, never from a
 * link; a centred 540 form sheet on tablet.
 */
export function ConfirmationSheet({
  busy = false,
  children,
  confirmLabel,
  confirmDisabledReason,
  confirmTestID,
  icon,
  note,
  onConfirm,
  onDismiss,
  secondaryAction,
  testID,
  title,
  tone = "destructive",
  visible,
}: ConfirmationSheetProps) {
  // Either action in flight locks the rest of the sheet, the X included.
  const locked = busy || secondaryAction?.busy === true;
  return (
    <FormSheet
      contentStyle={styles.content}
      locked={locked}
      onClose={onDismiss}
      testID={testID}
      visible={visible}
    >
      {icon === undefined ? (
        <>
          <SheetHeading>{title}</SheetHeading>
          {children}
          {note === undefined ? null : <Text variant="cuerpo">{note}</Text>}
        </>
      ) : (
        <View style={styles.hero}>
          <SheetLeadDisc icon={icon} testID="confirmation-sheet-disc" />
          <SheetHeading centred>{title}</SheetHeading>
          {children}
          {note === undefined ? null : (
            <Text style={styles.centred} variant="cuerpo">
              {note}
            </Text>
          )}
        </View>
      )}
      <View style={styles.actions}>
        <PrimaryButton
          busy={busy}
          disabled={(locked && !busy) || confirmDisabledReason !== undefined}
          disabledReason={confirmDisabledReason}
          label={confirmLabel}
          onPress={onConfirm}
          testID={confirmTestID}
          tone={tone === "destructive" ? "error" : tone}
        />
        {/* K02 still draws «Marcar contactada» here until ST-CONTACTS rebuilds it. */}
        {secondaryAction === undefined ? null : (
          <OutlinedButton
            busy={secondaryAction.busy}
            disabled={busy}
            label={secondaryAction.label}
            onPress={secondaryAction.onPress}
          />
        )}
      </View>
    </FormSheet>
  );
}

const styles = StyleSheet.create({
  // 24 pt from the content to the action block (design principles §6).
  actions: { gap: spacing.md, marginTop: spacing.md },
  centred: { textAlign: "center" },
  content: { gap: spacing.md },
  hero: { alignItems: "center", gap: spacing.md },
});
