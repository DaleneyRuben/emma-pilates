import type { PropsWithChildren } from "react";
import { StyleSheet, View } from "react-native";

import { FormSheet } from "./form-sheet";
import type { GlyphName } from "./glyph";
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
  /** The note at 14, as C04z2 and C04z4 draw it. */
  smallNote?: boolean;
  confirmLabel: string;
  confirmTestID?: string;
  /** The action waits for something, said under it (C17e: complete the NIT or CI). */
  confirmDisabledReason?: string;
  /** It waits, keeps its own words, and this says why under it in Destructivo (E-D32f). */
  confirmBlockedNote?: string;
  onConfirm: () => void;
  /** The X, the scrim, a swipe down and Android back (design principles §2). */
  onDismiss: () => void;
  /** It has left the screen (FormSheet's onDismissed): another sheet may open. */
  onDismissed?: () => void;
  /** The confirming request is in flight: the button spins, nothing else reacts. */
  busy?: boolean;
  /** «destructive» fills the action in Error (follow-up 226); «primary» in Palo de rosa (S24);
   * «destructivo» in Destructivo, for «Cerrar sesión» (follow-up 292). */
  tone?: "destructive" | "destructivo" | "primary";
  testID?: string;
  /** A solid way out above the action, such as «Ver otras clases de hoy» (idea 14). */
  alternative?: { label: string; onPress: () => void; testID?: string };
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
  alternative,
  busy = false,
  children,
  confirmBlockedNote,
  confirmLabel,
  confirmDisabledReason,
  confirmTestID,
  icon,
  note,
  onConfirm,
  onDismiss,
  onDismissed,
  smallNote = false,
  testID,
  title,
  tone = "destructive",
  visible,
}: ConfirmationSheetProps) {
  return (
    <FormSheet
      contentStyle={styles.content}
      locked={busy}
      onClose={onDismiss}
      onDismissed={onDismissed}
      testID={testID}
      visible={visible}
    >
      {icon === undefined ? (
        <>
          <SheetHeading>{title}</SheetHeading>
          {children}
          {note === undefined ? null : (
            <Text variant={smallNote ? "secundario" : "cuerpo"}>{note}</Text>
          )}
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
      <View
        style={[
          styles.actions,
          (alternative !== undefined || confirmBlockedNote !== undefined) && styles.twoActions,
        ]}
      >
        {alternative === undefined ? null : <PrimaryButton {...alternative} disabled={busy} />}
        <PrimaryButton
          busy={busy}
          disabled={confirmDisabledReason !== undefined || confirmBlockedNote !== undefined}
          disabledReason={confirmDisabledReason}
          label={confirmLabel}
          onPress={onConfirm}
          testID={confirmTestID}
          tone={tone === "destructive" ? "error" : tone}
        />
        {confirmBlockedNote === undefined ? null : (
          <Text
            accessibilityRole="alert"
            style={styles.centred}
            tone="destructivo"
            variant="secundario"
          >
            {confirmBlockedNote}
          </Text>
        )}
      </View>
    </FormSheet>
  );
}

const styles = StyleSheet.create({
  // 18 pt from the content to the action (C05c, C13x).
  actions: { gap: spacing.md, marginTop: spacing.smd },
  centred: { textAlign: "center" },
  content: { gap: spacing.md },
  // I14: the two actions of a sheet stand 8 pt apart.
  twoActions: { gap: spacing.sm },
  hero: { alignItems: "center", gap: spacing.md },
});
