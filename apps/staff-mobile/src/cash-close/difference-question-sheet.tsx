import type { CashCloseDto, CashCloseExplanationDto } from "@pilates/api-contracts";
import {
  Chevron,
  colors,
  fieldTextProps,
  FormSheet,
  Glyph,
  NoticeRow,
  PrimaryButton,
  spacing,
  Text,
  useRevealFocusedField,
} from "@pilates/mobile-core";
import { useState, type RefObject } from "react";
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from "react-native";

import { answersFor, explanationMaxLength, otherReason } from "./cash-close-explanation";
import { useExplainDifference, type SentAnswers } from "./use-explain-difference";

const question = "¿Qué pasó?";

type DifferenceQuestionProps = {
  close: CashCloseDto;
  fetcher: typeof globalThis.fetch;
  onAnsweredByOther: () => Promise<void>;
  onClose: () => void;
  /** Reads this close again; undefined when it could not, null when it has left Caja. */
  onReread: (closeId: string) => Promise<CashCloseDto | null | undefined>;
  onSaved: (explanation: CashCloseExplanationDto) => void;
  /** Outlives the sheet: an answer whose reply was lost is known when it opens again. */
  sentAnswers: RefObject<SentAnswers>;
  /** «Faltan Bs 10», «Ayer faltaron Bs 10». */
  title: string;
};

/**
 * 17B (owner, 2026-12-24): what happened with the difference of a closed day.
 * One tap saves; only «Otra cosa» asks for words. A correction opens on the
 * answer it has, and saves beside it, never over it.
 */
export function DifferenceQuestionSheet({
  close,
  fetcher,
  onAnsweredByOther,
  onClose,
  onReread,
  onSaved,
  sentAnswers,
  title,
}: DifferenceQuestionProps) {
  const current = close.explanation ?? null;
  const [writing, setWriting] = useState(false);
  const [words, setWords] = useState(current?.detail ?? "");
  const { failed, forgetFailure, leave, save, saving } = useExplainDifference({
    close,
    fetcher,
    onAnsweredByOther,
    onReread,
    onSaved,
    sentAnswers,
  });
  const dismiss = () => {
    leave();
    onClose();
  };
  const answers = answersFor(close.differenceCentavos);
  const typed = words.trim();

  return (
    <FormSheet
      contentStyle={styles.content}
      locked={saving !== null}
      onClose={dismiss}
      testID="difference-question"
      visible
    >
      <Text accessibilityRole="header" style={styles.title} tone="onRose" variant="cifra-grande">
        {title}
      </Text>
      <Text style={styles.question} variant="titulo-fila">
        {question}
      </Text>
      {failed ? (
        <NoticeRow
          bordered
          compact
          danger
          icon="info"
          message="No pudimos guardar tu respuesta. Inténtalo de nuevo."
          style={styles.failure}
          testID="difference-question-failed"
          top
        />
      ) : null}
      {writing ? (
        <>
          <View style={[styles.row, styles.writing]}>
            <Pressable
              accessibilityLabel="Volver"
              accessibilityRole="button"
              accessibilityState={{ disabled: saving !== null }}
              disabled={saving !== null}
              hitSlop={spacing.xs}
              onPress={() => {
                forgetFailure();
                setWriting(false);
              }}
              style={styles.disc}
              testID="difference-question-back"
            >
              <Glyph color={colors.text} name="chevronLeft" size={19} strokeWidth={1.7} />
            </Pressable>
            <Text style={styles.label} variant="titulo-fila">
              Otra cosa
            </Text>
          </View>
          <WordsField disabled={saving !== null} onChange={setWords} value={words} />
          <PrimaryButton
            busy={saving !== null}
            disabled={typed === ""}
            label="Guardar"
            onPress={() => {
              if (current?.reason === otherReason && current.detail === typed) onClose();
              else void save(otherReason, typed);
            }}
            testID="difference-question-save"
          />
        </>
      ) : (
        answers.map(({ icon, label, reason }, index) => {
          const chosen = current?.reason === reason;
          return (
            <Pressable
              accessibilityLabel={label}
              accessibilityRole="button"
              accessibilityState={{
                busy: saving === reason,
                disabled: saving !== null,
                selected: chosen,
              }}
              disabled={saving !== null}
              key={reason}
              needsOffscreenAlphaCompositing
              onPress={() => {
                forgetFailure();
                if (reason === otherReason) setWriting(true);
                else if (chosen) onClose();
                else void save(reason, null);
              }}
              style={[
                styles.row,
                index < answers.length - 1 && styles.line,
                saving !== null && saving !== reason && styles.waiting,
              ]}
              testID={`difference-answer-${reason}`}
            >
              <View style={[styles.disc, chosen && styles.discChosen]}>
                <Glyph
                  color={chosen ? colors.white : colors.text}
                  name={icon}
                  size={19}
                  strokeWidth={1.7}
                />
              </View>
              <Text style={styles.label} variant="titulo-fila">
                {label}
              </Text>
              {saving === reason ? (
                <ActivityIndicator
                  color={colors.primary}
                  size="small"
                  testID="difference-answer-saving"
                />
              ) : chosen ? (
                <Glyph color={colors.text} name="check" size={18} strokeWidth={2} />
              ) : (
                <Chevron flush />
              )}
            </Pressable>
          );
        })
      )}
    </FormSheet>
  );
}

/** On its own so it stands inside the sheet, which lifts it over the keyboard. */
function WordsField({
  disabled,
  onChange,
  value,
}: {
  disabled: boolean;
  onChange: (words: string) => void;
  value: string;
}) {
  const reveal = useRevealFocusedField();
  const { style, ...text } = fieldTextProps(value);
  return (
    <TextInput
      {...text}
      accessibilityLabel={question}
      autoFocus
      editable={!disabled}
      maxLength={explanationMaxLength}
      multiline
      onChangeText={onChange}
      onFocus={reveal}
      style={[styles.words, style]}
      testID="difference-question-words"
      value={value}
    />
  );
}

const styles = StyleSheet.create({
  content: { gap: 0 },
  disc: {
    alignItems: "center",
    backgroundColor: colors.secondaryTint,
    borderRadius: 20,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  discChosen: { backgroundColor: colors.primary },
  failure: { borderColor: colors.destructivo, marginBottom: spacing.sm },
  label: { flex: 1 },
  line: { borderBottomColor: colors.hairline, borderBottomWidth: 1 },
  question: { marginBottom: spacing.sm, marginTop: spacing.smLg },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.mdLg,
    minHeight: 60,
    opacity: 1,
  },
  title: { paddingRight: 44 },
  waiting: { opacity: 0.45 },
  words: {
    backgroundColor: colors.card,
    borderColor: colors.fieldBorder,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: spacing.lg,
    marginTop: spacing.sm,
    minHeight: 96,
    paddingHorizontal: spacing.mdLg,
    paddingVertical: spacing.md,
    textAlignVertical: "top",
  },
  writing: { minHeight: 52 },
});
