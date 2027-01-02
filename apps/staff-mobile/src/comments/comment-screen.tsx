import {
  getGetAdminFeedbackQueryKey,
  getListAdminFeedbackQueryKey,
  useGetAdminFeedback,
  useTriageAdminFeedback,
  type AdminFeedbackDto,
  type TriageFeedbackDtoStatus,
} from "@pilates/api-contracts";
import {
  NoticeRow,
  BrandToast,
  colors,
  FormField,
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
  useTransientNotice,
} from "@pilates/mobile-core";
import { useNavigation, useRoute } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

import { useStaffFetcher } from "../staff-fetcher";
import { bodyScroll } from "../ui/card-pieces";
import { EmailLine } from "../ui/email-line";
import { ClippedFormScrollView } from "../ui/foot-column";
import { useColumnWidth } from "../ui/review-column";
import { appLine, commentSentAt, senderRole, typeWords } from "./comment-words";
import { usePreviousScreenLabel } from "../ui/previous-screen-label";

const noticeMilliseconds = 3000;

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
  const notice = useTransientNotice(saved || undefined, noticeMilliseconds, () => setSaved(false));
  // What the server said last. A field nobody touched here follows it, or
  // «Guardar» would write back what someone else already changed.
  const [known, setKnown] = useState({ status: comment.status, note: comment.changeNote ?? "" });
  const latest = { status: comment.status, note: comment.changeNote ?? "" };
  if (latest.status !== known.status || latest.note !== known.note) {
    setKnown(latest);
    if (status === known.status) setStatus(latest.status);
    if (note === known.note) setNote(latest.note);
  }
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

  const actions = useRef<View>(null);
  const footer = (
    <View ref={actions} style={bodyScroll.end} testID="comment-footer">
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
    <>
      <ClippedFormScrollView revealAboveKeyboard={actions} testID="comment-form">
        {children}
        <View style={styles.status} testID="comment-status">
          <Text variant="compacto-600">Estado</Text>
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
            style={styles.note}
            value={note}
          />
          {failed ? (
            <NoticeRow bordered danger message="No pudimos guardar. Inténtalo de nuevo." />
          ) : null}
        </View>
        {footer}
      </ClippedFormScrollView>
      {notice === null ? null : (
        <BrandToast onClose={() => setSaved(false)} title="Comentario guardado" />
      )}
    </>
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
  const failed = comment.isError || (comment.isSuccess && comment.data.status !== 200);
  const columnWidth = useColumnWidth();
  const header = (
    <ScreenTopBar
      backLabel={backLabel}
      fullBleed
      onBack={() => navigation.goBack()}
      // E-F19d: alone in the middle, it starts where the centred column does (R01).
      tabletWidth={failed ? columnWidth : undefined}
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
      <Triage comment={row} key={row.id}>
        {/* Audit SE-21 (E-F19): her initials on the filled 40 pt disc, as in the list. */}
        <View style={[styles.card, styles.sender]} testID="comment-sender">
          <PersonAvatar name={row.senderName} photoUri={null} size={40} />
          <View style={styles.senderText}>
            <Text variant="titulo-fila">{row.senderName}</Text>
            <Text variant="secundario">{senderRole(row)}</Text>
            {/* STA-026: the email whole on its own line. */}
            <EmailLine email={row.senderEmail} />
          </View>
          <View style={styles.type} testID="comment-type">
            <Text tone="onDark" variant="pastilla">
              {typeWords[row.type]}
            </Text>
          </View>
        </View>
        <View style={styles.card} testID="comment-text">
          <Text variant="cuerpo">{row.text}</Text>
        </View>
        {/* Audit SE-22 (E-F19): each fact's label stands over its value. */}
        <View style={styles.facts} testID="comment-facts">
          <View style={styles.fact}>
            <Text variant="cuerpo">App</Text>
            <Text variant="titulo-fila">{appLine(row)}</Text>
          </View>
          <View style={styles.fact} testID="comment-fact-sent">
            <Text variant="cuerpo">Enviado</Text>
            <Text testID="comment-sent-at" variant="titulo-fila">
              {commentSentAt(row.createdAt)}
            </Text>
          </View>
        </View>
      </Triage>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { ...surfaces.card, paddingVertical: spacing.mdLg },
  fact: {
    flexDirection: "column",
    gap: spacing.xxs,
    paddingVertical: spacing.md,
  },
  facts: { ...surfaces.card, overflow: "hidden" },
  // E-F19: a note of several lines.
  note: { minHeight: 112 },
  screen: { paddingHorizontal: spacing.lg },
  sender: { alignItems: "center", flexDirection: "row", gap: spacing.md },
  senderText: { flex: 1, gap: 2 },
  status: { ...surfaces.controls, gap: spacing.md },
  type: {
    backgroundColor: colors.primary,
    borderRadius: radii.control,
    height: 24,
    justifyContent: "center",
    paddingHorizontal: spacing.sm,
  },
});
