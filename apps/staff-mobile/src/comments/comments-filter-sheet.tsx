import {
  useListAdminFeedback,
  type ListAdminFeedbackApp,
  type ListAdminFeedbackStatus,
  type ListAdminFeedbackType,
} from "@pilates/api-contracts";
import {
  Chip,
  FormSheet,
  PrimaryButton,
  SheetHeading,
  spacing,
  Text,
  TextButton,
} from "@pilates/mobile-core";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { useStaffFetcher } from "../staff-fetcher";
import { appFilterWords, commentCount, typeWords, type CommentFilters } from "./comment-words";

const types: readonly ListAdminFeedbackType[] = ["problem", "suggestion", "other"];
const apps: readonly ListAdminFeedbackApp[] = ["client", "staff"];

/**
 * Walkthrough n.º 11 (E-F25): «Filtrar comentarios» with Tipo and App, the
 * count the choice would show, and «Quitar filtros». The tab's status stays.
 */
export function CommentsFilterSheet({
  filters,
  onApply,
  onClose,
  status,
  visible,
}: {
  filters: CommentFilters;
  onApply: (filters: CommentFilters) => void;
  onClose: () => void;
  status: ListAdminFeedbackStatus;
  visible: boolean;
}) {
  // E-F25 (sheet pattern §2): the X, the scrim, a swipe or Android back close it.
  return (
    <FormSheet onClose={onClose} testID="comments-filter-sheet" visible={visible}>
      {visible ? <SheetBody filters={filters} onApply={onApply} status={status} /> : null}
    </FormSheet>
  );
}

function SheetBody({
  filters,
  onApply,
  status,
}: {
  filters: CommentFilters;
  onApply: (filters: CommentFilters) => void;
  status: ListAdminFeedbackStatus;
}) {
  const fetcher = useStaffFetcher();
  const [draft, setDraft] = useState<CommentFilters>(filters);
  const preview = useListAdminFeedback({ page: 1, pageSize: 1, status, ...draft }, { fetcher });
  const count = preview.data?.status === 200 ? preview.data.data.totalItems : undefined;

  const choice = <Value extends string>(
    label: string,
    value: Value | undefined,
    selected: Value | undefined,
    pick: (value: Value | undefined) => void,
  ) => (
    <Chip
      key={label}
      label={label}
      onPress={() => pick(value)}
      role="radio"
      selected={selected === value}
    />
  );

  return (
    <View style={styles.body}>
      <SheetHeading>Filtrar comentarios</SheetHeading>
      <View style={styles.group}>
        <Text variant="titulo-fila">Tipo</Text>
        <View style={styles.chips}>
          {choice("Todos", undefined, draft.type, (type) => setDraft({ ...draft, type }))}
          {types.map((type) =>
            choice(typeWords[type], type, draft.type, (picked) =>
              setDraft({ ...draft, type: picked }),
            ),
          )}
        </View>
      </View>
      <View style={styles.group}>
        <Text variant="titulo-fila">App</Text>
        <View style={styles.chips}>
          {choice("Las dos", undefined, draft.app, (app) => setDraft({ ...draft, app }))}
          {apps.map((app) =>
            choice(appFilterWords[app], app, draft.app, (picked) =>
              setDraft({ ...draft, app: picked }),
            ),
          )}
        </View>
      </View>
      <PrimaryButton
        label={count === undefined ? "Ver comentarios" : `Ver ${commentCount(count)}`}
        onPress={() => onApply(draft)}
      />
      <TextButton label="Quitar filtros" onPress={() => onApply({})} style={styles.clear} />
    </View>
  );
}

const styles = StyleSheet.create({
  body: { gap: spacing.md },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.smd },
  clear: { alignSelf: "center" },
  group: { gap: spacing.sm },
});
