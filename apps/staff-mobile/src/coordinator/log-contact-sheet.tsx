import {
  getGetAssistantClientOverviewQueryKey,
  getListClientContactsQueryKey,
  getListContactAlertsQueryKey,
  type LogClientContactDtoOutcome,
  type LoggedClientContactDto,
} from "@pilates/api-contracts";
import {
  Chip,
  FormField,
  FormSheet,
  isCompletePhone,
  NoticeRow,
  phoneWithFlag,
  PrimaryButton,
  SheetHeading,
  spacing,
  Text,
} from "@pilates/mobile-core";
import { type QueryClient, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { useStaffFetcher } from "../staff-fetcher";
import { CardLabel } from "../ui/card-pieces";
import { createCoordinatorApi } from "./coordinator-api";
import { contactOutcomeLabels } from "./contact-list-copy";
import { firstClassQueryKey } from "./first-class/use-first-class";

/** Who a contact is logged with: enough for the sheet's line and the banner. */
export type ContactTarget = { clientId: string; name: string; phone: string | null };

/** The note's limit (backend `LogClientContactDto`). */
export const contactNoteMaxLength = 500;

const outcomes = Object.keys(contactOutcomeLabels) as LogClientContactDtoOutcome[];

/** A logged or undone contact changes Para contactar, her ficha and her history. */
export function refreshClientContacts(queryClient: QueryClient, clientId: string) {
  for (const queryKey of [
    getListContactAlertsQueryKey(),
    firstClassQueryKey(),
    getListClientContactsQueryKey(clientId),
    getGetAssistantClientOverviewQueryKey(clientId),
  ]) {
    void queryClient.invalidateQueries({ queryKey });
  }
}

/**
 * E-K07 «Anotar contacto» (K07a when saving fails): what happened as one of
 * five chips, an optional note with its counter, and «Guardar», which says
 * «Elige qué pasó» until a chip is picked. Opened from the K08 banner, the
 * Para contactar sheet, her ficha and her history.
 */
export function LogContactSheet({
  onClose,
  onLogged,
  target,
}: {
  onClose: () => void;
  onLogged: (target: ContactTarget, contact: LoggedClientContactDto) => void;
  target: ContactTarget | null;
}) {
  if (target === null) return null;
  return (
    <LogContactForm key={target.clientId} onClose={onClose} onLogged={onLogged} target={target} />
  );
}

function LogContactForm({
  onClose,
  onLogged,
  target,
}: {
  onClose: () => void;
  onLogged: (target: ContactTarget, contact: LoggedClientContactDto) => void;
  target: ContactTarget;
}) {
  const fetcher = useStaffFetcher();
  const queryClient = useQueryClient();
  const [outcome, setOutcome] = useState<LogClientContactDtoOutcome | null>(null);
  const [note, setNote] = useState("");
  const log = useMutation({
    mutationFn: (chosen: LogClientContactDtoOutcome) => {
      const trimmed = note.trim();
      return createCoordinatorApi(fetcher).logContact(target.clientId, {
        outcome: chosen,
        ...(trimmed === "" ? {} : { note: trimmed }),
      });
    },
    onSuccess: (contact) => {
      refreshClientContacts(queryClient, target.clientId);
      onLogged(target, contact);
    },
  });
  const phone =
    target.phone !== null && isCompletePhone(target.phone) ? phoneWithFlag(target.phone) : null;

  return (
    <FormSheet locked={log.isPending} onClose={onClose} testID="log-contact-sheet" visible>
      <View style={styles.heading}>
        <SheetHeading>Anotar contacto</SheetHeading>
        <Text variant="secundario">
          {phone === null ? target.name : `${target.name} · ${phone}`}
        </Text>
      </View>
      <CardLabel>¿Qué pasó?</CardLabel>
      <View accessibilityRole="radiogroup" style={styles.chips}>
        {outcomes.map((option) => (
          <Chip
            key={option}
            label={contactOutcomeLabels[option]}
            onPress={() => setOutcome(option)}
            role="radio"
            selected={outcome === option}
            testID={`contact-outcome-${option}`}
          />
        ))}
      </View>
      <View style={styles.note}>
        <FormField
          label="Nota"
          maxLength={contactNoteMaxLength}
          multiline
          onChangeText={setNote}
          optional
          style={styles.noteField}
          testID="log-contact-note"
          value={note}
        />
        <Text style={styles.counter} variant="secundario">
          {`${note.length}/${contactNoteMaxLength}`}
        </Text>
      </View>
      <View style={styles.actions}>
        {log.isError ? (
          <View accessibilityRole="alert">
            <NoticeRow
              bordered
              danger
              message="No pudimos anotar el contacto. Inténtalo de nuevo."
              testID="log-contact-failed"
            />
          </View>
        ) : null}
        <PrimaryButton
          busy={log.isPending}
          disabled={outcome === null}
          disabledReason="Elige qué pasó"
          label="Guardar"
          onPress={() => {
            if (outcome !== null) log.mutate(outcome);
          }}
          testID="log-contact-save"
        />
      </View>
    </FormSheet>
  );
}

const styles = StyleSheet.create({
  actions: { gap: spacing.sm, marginTop: spacing.xs },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  counter: { textAlign: "right" },
  heading: { gap: spacing.xs },
  note: { gap: spacing.xs },
  noteField: { minHeight: 88, textAlignVertical: "top" },
});
