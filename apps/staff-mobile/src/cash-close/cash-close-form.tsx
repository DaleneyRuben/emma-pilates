import { recordCashClose, type CashCloseDto, formatMoney } from "@pilates/api-contracts";
import {
  colors,
  ConfirmationSheet,
  fieldTextProps,
  FormField,
  NoticeRow,
  OutlinedButton,
  PrimaryButton,
  radii,
  spacing,
  surfaces,
  Text,
} from "@pilates/mobile-core";
import { randomUUID } from "expo-crypto";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { StyleSheet, TextInput, View } from "react-native";

import { RowCard } from "../ui/card-pieces";
import { ValueRow } from "../ui/value-row";
import { asksExplanation } from "./cash-close-explanation";
import { CashCloseFrame } from "./cash-close-frame";
import {
  cashCloseFailure,
  cashCloseProblems,
  describeDifference,
  differenceValue,
  formatSignedBolivianos,
  parseCountedCentavos,
} from "./cash-close-format";
import { useIsTablet } from "../ui/use-is-tablet";

const question = "¿Cuánto efectivo hay en la caja?";

const problemCode = (body: unknown): string | null => {
  const code = (body as { code?: unknown } | null)?.code;
  return typeof code === "string" ? code : null;
};

/**
 * One close at a time per Branch, with the key that lets a lost response
 * replay. A close whose difference will be asked about (17B) waits in
 * `left` until the confirmation has left the screen: iOS shows one sheet at a time.
 */
export function useRecordCashClose(
  branchId: string,
  fetcher: typeof globalThis.fetch,
  onClosed: (close: CashCloseDto | null, failure: string | null) => Promise<void>,
  /** V01-7: more cash came in since the count, so nothing was closed. */
  onExpectedChanged: () => Promise<void>,
) {
  const [idempotencyKey] = useState(() => randomUUID());
  const [submitting, setSubmitting] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const waiting = useRef<CashCloseDto | null>(null);
  const record = async (countedCentavos: number, expectedCentavos: number, note: string | null) => {
    setSubmitting(true);
    setFailure(null);
    try {
      const response = await recordCashClose(
        { branchId, countedCentavos, expectedCentavos, note },
        { headers: { "idempotency-key": idempotencyKey } },
        fetcher,
      );
      if (response.status === 201) {
        if (asksExplanation(response.data)) waiting.current = response.data;
        else await onClosed(response.data, null);
        return;
      }
      const code = problemCode(response.data);
      if (code === "cash_close_expected_changed") {
        await onExpectedChanged();
        return;
      }
      const message = (code === null ? undefined : cashCloseProblems[code]) ?? cashCloseFailure;
      setFailure(message);
      if (code === "cash_close_already_recorded") await onClosed(null, message);
    } catch {
      setFailure(cashCloseFailure);
    } finally {
      setSubmitting(false);
    }
  };
  /** The confirmation has left the screen. */
  const left = () => {
    const close = waiting.current;
    waiting.current = null;
    if (close !== null) void onClosed(close, null);
  };
  return { failure, left, record, submitting };
}

/**
 * FIX-083 (Cerrar caja pick A): she counts first, in one large amount field,
 * and closing asks once more because a close cannot be undone. A blind count
 * (decision 3.5, `CashTodayDto.blindCount`, E-S05) shows only the count and
 * «Nota (opcional)»; otherwise (E-S08a) the expected cash and the difference
 * appear under the count once she has typed it (FIX-090).
 */
export function CashCloseForm({
  blind,
  branch,
  expectedCentavos,
  fetcher,
  keyboardOffset,
  lead,
  onClosed,
  onExpectedChanged,
  onNoCash,
  onTyping,
  root,
  voidedCashCentavos,
}: {
  /** The Assistant counts without seeing what is expected (decision 3.5). */
  blind: boolean;
  branch: { id: string; name: string };
  expectedCentavos: number;
  fetcher: typeof globalThis.fetch;
  keyboardOffset?: number;
  /** What leads the body, such as the Branch chips. */
  lead?: ReactNode;
  onClosed: (close: CashCloseDto | null, failure: string | null) => Promise<void>;
  onExpectedChanged: () => Promise<void>;
  /** E34 (owner, 2026-12-02, pick A): back to closing at zero, on a day without cash payments. */
  onNoCash?: () => void;
  /** The Branch once she types here, also if she erases it to type again; null once the form is gone. */
  onTyping: (branchId: string | null) => void;
  root: boolean;
  voidedCashCentavos: number;
}) {
  const tablet = useIsTablet();
  const [counted, setCounted] = useState("");
  // V01-7: what was expected when she counted, not what a refresh says since.
  const [expectedAtCount, setExpectedAtCount] = useState(expectedCentavos);
  const [note, setNote] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [focused, setFocused] = useState(false);
  const [noting, setNoting] = useState(false);
  const [countTop, setCountTop] = useState<number | null>(null);
  const { failure, left, record, submitting } = useRecordCashClose(
    branch.id,
    fetcher,
    onClosed,
    async () => {
      await onExpectedChanged();
      setCounted("");
    },
  );
  // However it goes: closed here or by someone else, or another Branch.
  useEffect(() => () => onTyping(null), [onTyping]);
  const countedCentavos = parseCountedCentavos(counted);
  const differenceCentavos = countedCentavos === null ? null : countedCentavos - expectedCentavos;
  const difference = differenceCentavos === null ? null : describeDifference(differenceCentavos);

  const close = async () => {
    if (countedCentavos === null) return;
    await record(countedCentavos, expectedAtCount, note.trim() === "" ? null : note.trim());
    setConfirming(false);
  };

  const footer = (
    <>
      <PrimaryButton
        disabled={countedCentavos === null}
        label="Cerrar caja"
        onPress={() => setConfirming(true)}
        testID="cash-close-submit"
      />
      {onNoCash === undefined ? null : (
        // 337d (E-S05k): a secondary action is the outlined button.
        <OutlinedButton
          label="No hay efectivo"
          onPress={onNoCash}
          testID="cash-close-no-cash-link"
        />
      )}
    </>
  );

  return (
    <CashCloseFrame
      footer={footer}
      keyboardOffset={keyboardOffset}
      // Review of PR 455: a blind count may show its buttons above the
      // keyboard; otherwise the difference grows under the count, which stays.
      // E-S05kTH: on a landscape iPad they do not fit, so the count stays too.
      revealEnd={noting}
      revealEndFrom={blind && focused ? countTop : null}
      root={root}
    >
      {lead}
      <View
        onLayout={(event) => setCountTop(event.nativeEvent.layout.y)}
        style={styles.card}
        testID="cash-close-count"
      >
        <Text variant="titulo-fila">{question}</Text>
        <View
          style={[
            styles.amount,
            tablet && styles.amountTablet,
            (focused || counted !== "") && styles.amountFocused,
          ]}
          testID="cash-close-amount"
        >
          <Text variant="titulo-fila">Bs</Text>
          <TextInput
            {...fieldTextProps(counted, "cifra-grande")}
            accessibilityLabel={question}
            keyboardType="decimal-pad"
            onBlur={() => setFocused(false)}
            onChangeText={(text) => {
              setCounted(text);
              setExpectedAtCount(expectedCentavos);
              onTyping(branch.id);
            }}
            onFocus={() => setFocused(true)}
            placeholder="0"
            style={[fieldTextProps(counted, "cifra-grande").style, styles.input]}
            testID="cash-close-counted"
            value={counted}
          />
        </View>
      </View>
      {/* FIX-090: what the payments expect only reads once she has counted. */}
      {blind ||
      countedCentavos === null ||
      difference === null ||
      differenceCentavos === null ? null : (
        <RowCard inset="fact">
          <View
            accessibilityLabel={`Esperado según los pagos, ${formatMoney(expectedCentavos)}`}
            accessible
          >
            <ValueRow
              compact
              label="Esperado según los pagos"
              value={formatMoney(expectedCentavos)}
            />
          </View>
          {voidedCashCentavos > 0 ? (
            <View
              accessibilityLabel={`Ventas anuladas (efectivo en caja), ${formatMoney(voidedCashCentavos)}`}
              accessible
            >
              <ValueRow
                compact
                label="Ventas anuladas (efectivo en caja)"
                value={formatMoney(voidedCashCentavos)}
              />
            </View>
          ) : null}
          <View
            accessibilityLabel={`Diferencia · ${formatSignedBolivianos(differenceCentavos)} · ${difference.label}`}
            accessible
          >
            <ValueRow
              compact
              label="Diferencia"
              value={
                <Text tone={difference.tone} variant="compacto-600">
                  {differenceValue(differenceCentavos)}
                </Text>
              }
            />
          </View>
        </RowCard>
      )}
      <View style={styles.card}>
        <FormField
          label="Nota"
          optional
          maxLength={500}
          onBlur={() => setNoting(false)}
          onChangeText={(text) => {
            setNote(text);
            onTyping(branch.id);
          }}
          onFocus={() => setNoting(true)}
          testID="cash-close-note"
          value={note}
        />
      </View>
      {failure === null ? null : (
        <View accessibilityLabel={failure} accessibilityRole="alert">
          <NoticeRow bordered message={failure} />
        </View>
      )}
      <ConfirmationSheet
        busy={submitting}
        confirmLabel="Cerrar caja"
        confirmTestID="cash-close-confirm"
        note={
          countedCentavos === null
            ? undefined
            : `Contaste ${formatMoney(countedCentavos)} en ${branch.name}. No se puede deshacer.`
        }
        onConfirm={() => void close()}
        onDismiss={() => setConfirming(false)}
        onDismissed={left}
        testID="cash-close-confirmation"
        title="¿Cerrar la caja de hoy?"
        tone="primary"
        visible={confirming}
      />
    </CashCloseFrame>
  );
}

const styles = StyleSheet.create({
  amount: {
    alignItems: "center",
    backgroundColor: colors.card,
    borderColor: colors.borderStrong,
    borderRadius: radii.button,
    borderWidth: 1.5,
    flexDirection: "row",
    gap: spacing.md,
    // E-S05, S05a, S05b, E-S08a: the boards' 64 pt field, 20 pt inset.
    height: 64,
    paddingHorizontal: spacing.xlSm,
  },
  // E-S05T.
  amountTablet: { height: 76 },
  amountFocused: { borderColor: colors.fieldBorder, borderWidth: 2 },
  // A question and its field: no lines, as wide as the button (344u).
  card: { ...surfaces.controls, gap: spacing.md },
  input: { flex: 1, padding: 0 },
});
