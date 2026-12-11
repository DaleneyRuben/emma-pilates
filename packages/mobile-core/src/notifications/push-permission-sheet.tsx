import { StyleSheet, View } from "react-native";

import { FormSheet } from "../ui/form-sheet";
import { PrimaryButton } from "../ui/primary-button";
import { SheetHeading } from "../ui/sheet-header";
import { SheetLeadDisc } from "../ui/sheet-pieces";
import { Text } from "../ui/text";
import { spacing } from "../ui/tokens";

// ADR-0067: the project's own explanation; only its yes opens the system
// prompt. The Rosa Emma boards «CP» and E-A11 draw it centred on the white
// sheet with the bell disc. Each app passes its own title and text
// (walkthrough n.º 16): client «Te avisamos antes de cada clase y de
// novedades de tu plan.» (OQ-6), staff «Te avisamos cuando cambie una clase
// o haya algo por revisar.». Closing the sheet declines (design principles
// §2); the X keeps the Maestro subflows' «push-permission-decline».
export function PushPermissionSheet({
  onAccept,
  onDecline,
  reason,
  title = "¿Te avisamos?",
  visible,
}: {
  onAccept: () => void;
  onDecline: () => void;
  reason: string;
  title?: string;
  visible: boolean;
}) {
  return (
    <FormSheet
      closeTestID="push-permission-decline"
      contentStyle={styles.content}
      onClose={onDecline}
      testID="push-permission-sheet"
      visible={visible}
    >
      <SheetLeadDisc icon="bell" testID="push-permission-disc" />
      <SheetHeading centred>{title}</SheetHeading>
      <Text style={styles.reason} variant="cuerpo">
        {reason}
      </Text>
      <View style={styles.actions}>
        <PrimaryButton
          label="Activar notificaciones"
          onPress={onAccept}
          testID="push-permission-accept"
        />
      </View>
    </FormSheet>
  );
}

const styles = StyleSheet.create({
  actions: { alignSelf: "stretch", marginTop: spacing.md },
  content: { alignItems: "center", gap: spacing.md },
  reason: { paddingHorizontal: spacing.md, textAlign: "center" },
});
