import {
  getGetAdminFeedbackQueryKey,
  getListAdminFeedbackQueryKey,
  useGetAdminFeedback,
  useTriageAdminFeedback,
  type AdminFeedbackDto,
  type TriageFeedbackDtoStatus,
} from "@pilates/api-contracts";
import {
  colors,
  FormField,
  FormScrollView,
  InlineError,
  LoadingState,
  PersonAvatar,
  PrimaryButton,
  QueryFailure,
  radii,
  Screen,
  ScreenTopBar,
  SegmentedTabs,
  spacing,
  surfaces,
  Text,
} from "@pilates/mobile-core";
import { useNavigation, useRoute } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import { StyleSheet, View } from "react-native";

import { useStaffFetcher } from "../staff-fetcher";
import { bodyScroll } from "../ui/card-pieces";
import { appLine, commentSentAt, senderLine, typeWords } from "./comment-words";
import { usePreviousScreenLabel } from "../ui/previous-screen-label";

const statuses: readonly { key: TriageFeedbackDtoStatus; label: string }[] = [
  { key: "new", label: "Nuevo" },
  { key: "reviewed", label: "Revisado" },
  { key: "resolved", label: "Resuelto" },
];

// The comment (`children`) and its triage scroll above E-F19's fixed footer
// panel, which holds «Guardar» and rises with the keyboard.
function Triage({ children, comment }: { children: ReactNode; comment: AdminFeedbackDto }) {
  const fetcher = useStaffFetcher();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<TriageFeedbackDtoStatus>(comment.status);
  const [note, setNote] = useState(comment.changeNote ?? "");
  const [saved, setSaved] = useState(false);
  const triage = useTriageAdminFeedback({
    fetcher,
    mutation: {
      // The generated fetcher resolves a refusal too: only a 200 is saved.
      onSuccess: (response) => {
        if (response.status !== 200) return;
        setSaved(true);
        void queryClient.invalidateQueries({ queryKey: getListAdminFeedbackQueryKey() });
        void queryClient.invalidateQueries({
          queryKey: getGetAdminFeedbackQueryKey(comment.id),
        });
      },
    },
  });
  const failed = triage.isError || (triage.data !== undefined && triage.data.status !== 200);

  const footer = (
    <View style={bodyScroll.end} testID="comment-footer">
      <PrimaryButton
        busy={triage.isPending}
        label="Guardar"
        onPress={() =>
          triage.mutate({
            feedbackId: comment.id,
            data: { status, changeNote: note.trim() === "" ? null : note.trim() },
          })
        }
      />
    </View>
  );

  return (
    <View style={bodyScroll.clip}>
      <FormScrollView contentContainerStyle={bodyScroll.content}>
        {children}
        <View style={styles.card}>
          <Text variant="etiqueta">Estado</Text>
          <SegmentedTabs
            onSelect={(next) => {
              setSaved(false);
              setStatus(next);
            }}
            options={statuses}
            selected={status}
          />
          <FormField
            hint="Nota interna: la clienta o el equipo no la ven."
            label="Qué cambiamos"
            maxLength={500}
            multiline
            onChangeText={(text) => {
              setSaved(false);
              setNote(text);
            }}
            placeholder="Ej.: Arreglamos la lista de reservas en la versión 1.0.2."
            value={note}
          />
          {failed ? <InlineError>No pudimos guardar. Inténtalo de nuevo.</InlineError> : null}
          {saved ? <Text variant="secundario">Guardado.</Text> : null}
        </View>
        {footer}
      </FormScrollView>
    </View>
  );
}

/**
 * Walkthrough n.º 11 (E-F19): one comment with who sent it, the text, the
 * app and when; the Administrator marks it Nuevo, Revisado or Resuelto with
 * «Qué cambiamos» as the internal note, as on the admin web.
 */
export function CommentScreen({
  route: given,
}: { route?: { params: { feedbackId: string } } } = {}) {
  const navigation = useNavigation<{ goBack: () => void }>();
  const backLabel = usePreviousScreenLabel();
  // Beside Comentarios on a tablet (F18T) the panel names the comment itself.
  const route = useRoute();
  const { feedbackId } = given?.params ?? (route.params as { feedbackId: string });
  const fetcher = useStaffFetcher();
  const comment = useGetAdminFeedback(feedbackId, { fetcher });
  const header = (
    <ScreenTopBar
      backLabel={backLabel}
      fullBleed
      onBack={() => navigation.goBack()}
      title="Comentario"
    />
  );

  if (comment.isPending) {
    return (
      <Screen style={styles.screen}>
        {header}
        <LoadingState label="Cargando comentario" />
      </Screen>
    );
  }
  if (comment.isError || comment.data.status !== 200) {
    return (
      <Screen style={styles.screen}>
        {header}
        <QueryFailure
          label="No pudimos cargar el comentario."
          onRetry={() => void comment.refetch()}
        />
      </Screen>
    );
  }

  const row = comment.data.data;
  return (
    <Screen style={styles.screen}>
      {header}
      <Triage comment={row} key={`${row.id}-${row.status}`}>
        {/* Audit SE-21 (E-F19): her initials on the filled 40 pt disc, as in the list. */}
        <View style={[styles.card, styles.sender]} testID="comment-sender">
          <PersonAvatar name={row.senderName} photoUri={null} size={40} />
          <View style={styles.senderText}>
            <Text variant="titulo-fila">{row.senderName}</Text>
            <Text variant="secundario">{senderLine(row)}</Text>
          </View>
          <View style={styles.type} testID="comment-type">
            <Text tone="onDark" variant="pastilla">
              {typeWords[row.type]}
            </Text>
          </View>
        </View>
        <View style={styles.card}>
          <Text variant="cuerpo">{row.text}</Text>
        </View>
        <View style={styles.facts}>
          <View style={styles.fact}>
            <Text style={styles.factLabel} variant="cuerpo">
              App
            </Text>
            <Text style={styles.factValue} variant="titulo-fila">
              {appLine(row)}
            </Text>
          </View>
          <View style={[styles.fact, styles.divided]}>
            <Text style={styles.factLabel} variant="cuerpo">
              Enviado
            </Text>
            <Text style={styles.factValue} testID="comment-sent-at" variant="titulo-fila">
              {commentSentAt(row.createdAt)}
            </Text>
          </View>
        </View>
      </Triage>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { ...surfaces.card, gap: spacing.smd, padding: spacing.lg },
  divided: { borderTopColor: colors.hairline, borderTopWidth: 1 },
  fact: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  // Android measures a lone value short and cut «jue 3 dic · 10:22» at its
  // hour (walk of #437): the value takes the row's room and wraps instead.
  factLabel: { flexShrink: 0 },
  factValue: { flex: 1, textAlign: "right" },
  facts: { ...surfaces.card, overflow: "hidden" },
  screen: { paddingHorizontal: spacing.lg },
  sender: { alignItems: "center", flexDirection: "row", gap: spacing.md },
  senderText: { flex: 1, gap: 2 },
  type: {
    backgroundColor: colors.primary,
    borderRadius: radii.control,
    height: 24,
    justifyContent: "center",
    paddingHorizontal: spacing.sm,
  },
});
