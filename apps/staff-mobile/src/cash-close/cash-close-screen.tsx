import {
  getGetTodayCashCloseQueryKey,
  useGetTodayCashClose,
  type CashCloseDto,
  type CashCloseExplanationDto,
  type CashTodayDto,
  formatMoney,
  formatTitleDate,
  getTodayCashClose,
} from "@pilates/api-contracts";
import { LoadingState, NoticeRow, QueryFailure, Screen, spacing } from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { CenteredCard } from "../assistant/assistant-layout";
import { bodyScroll, taskEdges } from "../ui/card-pieces";
import { BranchCard, useCashBranches } from "../ui/branch-chips";
import { readFailed } from "../query-reads";
import { useStaffFetcher } from "../staff-fetcher";
import { BackBar } from "../ui/back-bar";
import { RootHeader } from "../ui/root-header";
import { useIsStackRoot } from "../ui/use-is-stack-root";
import { asksExplanation, earlierDifference } from "./cash-close-explanation";
import { CashCloseForm } from "./cash-close-form";
import { summaryDifference } from "./cash-close-format";
import { CashCloseFrame } from "./cash-close-frame";
import { CashCloseNoCash } from "./cash-close-no-cash";
import { CashCloseSummary } from "./cash-close-summary";
import { DifferenceQuestionSheet } from "./difference-question-sheet";
import { EarlierDifferenceCard } from "./earlier-difference-card";
import type { SentAnswers } from "./use-explain-difference";

// S25: the Assistant's (or the Administrator's) daily Cash Close (BKO-003).
export function CashCloseScreen() {
  const navigation = useNavigation<{ goBack: () => void }>();
  // The Assistant's Caja tab; the Administrator opens it from Pagos.
  const root = useIsStackRoot();
  const fetcher = useStaffFetcher();
  const queryClient = useQueryClient();
  const branches = useCashBranches();
  const branchId = branches.branch?.id ?? "";
  const today = useGetTodayCashClose(
    { branchId },
    { fetcher, query: { enabled: branchId !== "", refetchOnMount: "always" } },
  );
  const [notice, setNotice] = useState<{
    branchId: string;
    info: boolean;
    message: string;
    /** E-S05f, E-S08c: a strip without the rule the others carry. */
    plain?: boolean;
  } | null>(null);
  // 17B: the close «¿Qué pasó?» asks about, today's or an earlier day's.
  // Held here: an earlier day leaves Caja as soon as its answer is saved.
  const [asked, setAsked] = useState<{ close: CashCloseDto; earlier: boolean } | null>(null);
  const sentAnswers = useRef<SentAnswers>(new Map());
  // The Branch whose count she is typing: a refresh that fails leaves it be.
  const [typingAt, setTypingAt] = useState<string | null>(null);
  // Pick C's «Sí hay efectivo en la caja» opens the count after all.
  const [countAnyway, setCountAnyway] = useState(false);
  // AFT-018: the keyboard's avoidance measures from the body's top, under the band.
  const [bandBottom, setBandBottom] = useState(0);
  const day = today.data?.status === 200 ? today.data.data : undefined;
  const blind = day?.blindCount === true;

  const readToday = () => getTodayCashClose({ branchId }, undefined, fetcher).catch(() => null);

  const refresh = async (close: CashCloseDto | null, failure: string | null) => {
    setNotice(failure === null ? null : { branchId, info: false, message: failure });
    if (close !== null && day !== undefined) {
      queryClient.setQueryData(getGetTodayCashCloseQueryKey({ branchId }), {
        ...today.data,
        data: { ...day, close },
      });
      if (asksExplanation(close)) setAsked({ close, earlier: false });
      // V13-6: a sale may have been voided since Caja was opened.
      const now = await readToday();
      if (now?.status !== 200) return;
      const { voidedCashCentavos } = now.data;
      queryClient.setQueryData<typeof now>(getGetTodayCashCloseQueryKey({ branchId }), (shown) =>
        shown?.status === 200 ? { ...shown, data: { ...shown.data, voidedCashCentavos } } : shown,
      );
      return;
    }
    await queryClient.invalidateQueries({ queryKey: getGetTodayCashCloseQueryKey({ branchId }) });
  };

  const askedClose =
    asked === null
      ? undefined
      : ([day?.close, day?.toExplain].find((close) => close?.id === asked.close.id) ?? asked.close);
  // Reads Caja again on the side: a read that fails changes nothing, so the
  // count being typed under the question is never lost to it.
  const reread = async (): Promise<CashTodayDto | null> => {
    const response = await readToday();
    if (response?.status !== 200) return null;
    queryClient.setQueryData(getGetTodayCashCloseQueryKey({ branchId }), response);
    return response.data;
  };
  // V01-7: a payment came in while she counted. A blind count hears that much
  // and never the total (owner, 2026-12-30).
  const expectedChanged = async () => {
    const read = await reread();
    setNotice({
      branchId,
      info: true,
      plain: true,
      message:
        read === null || read.blindCount === true
          ? "Entró otro pago. Cuenta otra vez."
          : `Entró otro pago: ahora se esperan ${formatMoney(read.expectedCentavos)} en efectivo. Cuenta otra vez.`,
    });
  };
  const answered = (explanation: CashCloseExplanationDto) => {
    setAsked(null);
    setNotice(null);
    // Over what is shown by then: Caja may have been read while it was saved.
    queryClient.setQueryData<typeof today.data>(
      getGetTodayCashCloseQueryKey({ branchId }),
      (shown) => {
        if (shown?.status !== 200) return shown;
        const { close, toExplain } = shown.data;
        return {
          ...shown,
          data:
            asked?.earlier === false && close
              ? { ...shown.data, close: { ...close, explanation } }
              : { ...shown.data, toExplain: toExplain?.id === asked?.close.id ? null : toExplain },
        };
      },
    );
    // An earlier day may still wait behind the one just answered.
    if (asked?.earlier === true) void reread();
  };
  const answeredByOther = async () => {
    setAsked(null);
    await reread();
    setNotice({ branchId, info: true, message: "Otra persona ya respondió." });
  };
  // The answer whose reply was lost may be saved: undefined when Caja could
  // not be read, null when it has left Caja, as an earlier day does once answered.
  const savedAnswer = async (id: string) => {
    const read = await reread();
    if (read === null) return undefined;
    return [read.close, read.toExplain].find((one) => one?.id === id) ?? null;
  };
  const ask = (close: CashCloseDto) => {
    setNotice(null);
    setAsked({ close, earlier: close.id !== day?.close?.id });
  };

  // E-S04: the Branch chips lead the body on their own white card.
  const lead = (
    <BranchCard
      label="Sucursal"
      onSelect={(id) => {
        setNotice(null);
        setAsked(null);
        setCountAnyway(false);
        branches.select(id);
      }}
      options={branches.options}
      selectedId={branches.branch?.id ?? null}
      testIDPrefix="cash-close-branch"
    />
  );
  const noticeRow =
    // Said only at the Branch it is about, even when its read ends later.
    notice?.branchId !== branchId ? null : (
      <View accessibilityLabel={notice.message} accessibilityRole="alert">
        <NoticeRow
          bordered={notice.plain !== true}
          compact={notice.info}
          danger={!notice.info}
          icon={notice.info ? "info" : "alert"}
          message={notice.message}
          testID="cash-close-notice"
        />
      </View>
    );
  // Over the count of a day still open (17B).
  const openLead = (
    <>
      {lead}
      {noticeRow}
      {day?.toExplain ? (
        <EarlierDifferenceCard close={day.toExplain} onPress={ask} today={day.businessDate} />
      ) : null}
    </>
  );
  const plain = (content: ReactNode) => (
    <CashCloseFrame root={root}>
      {lead}
      {content}
    </CashCloseFrame>
  );

  const typing = day !== undefined && typingAt === branchId;
  let body;
  if (branches.isError && !typing) {
    body = plain(
      <QueryFailure label="No pudimos cargar la caja de hoy." onRetry={() => branches.refetch()} />,
    );
  } else if (branches.isPending || branches.branch === null || today.isPending) {
    body = plain(<LoadingState label="Cargando la caja de hoy" />);
  } else if (day === undefined || (readFailed(today) && !typing)) {
    body = plain(
      <QueryFailure
        label="No pudimos cargar la caja de hoy."
        onRetry={() => {
          branches.refetch();
          void today.refetch();
        }}
      />,
    );
  } else if (day.close !== null) {
    body = (
      <CashCloseSummary
        close={day.close}
        onExplain={ask}
        lead={
          <>
            {lead}
            {noticeRow}
          </>
        }
        root={root}
        voidedCashCentavos={day.voidedCashCentavos}
      />
    );
  } else if (!blind && day.cashPaymentCount === 0 && !countAnyway) {
    // OQ-14 (a): a blind count never hears that there was no cash today.
    body = (
      <CashCloseNoCash
        branch={branches.branch}
        fetcher={fetcher}
        key={branchId}
        lead={openLead}
        onClosed={refresh}
        onExpectedChanged={expectedChanged}
        onHasCash={() => setCountAnyway(true)}
        root={root}
      />
    );
  } else {
    body = (
      <CashCloseForm
        blind={blind}
        branch={branches.branch}
        expectedCentavos={day.expectedCentavos}
        fetcher={fetcher}
        keyboardOffset={bandBottom}
        key={branchId}
        lead={openLead}
        onClosed={refresh}
        onExpectedChanged={expectedChanged}
        onTyping={setTypingAt}
        onNoCash={
          !blind && day.cashPaymentCount === 0 && countAnyway
            ? () => setCountAnyway(false)
            : undefined
        }
        root={root}
        voidedCashCentavos={day.voidedCashCentavos ?? 0}
      />
    );
  }

  // E-S08a/b: from Pagos the chips name the Branch, so the date stands alone.
  const where =
    day === undefined || branches.branch === null
      ? undefined
      : root
        ? `${formatTitleDate(day.businessDate)} · ${branches.branch.name}`
        : formatTitleDate(day.businessDate);
  const title = day?.close ? "Caja" : "Cerrar caja";

  // The band stays put above the body (E-S04); from Pagos the screen is a task
  // whose footer panel keeps the bottom safe area (E-S08).
  return (
    <Screen
      edges={root ? undefined : taskEdges}
      style={[styles.screen, !root && bodyScroll.taskScreen]}
    >
      {/* E-S05T, 10A: the header keeps the edges of the centred count. */}
      <View
        onLayout={(event) => {
          const { height, y } = event.nativeEvent.layout;
          setBandBottom(y + height);
        }}
        testID="cash-close-band"
      >
        {root ? (
          <RootHeader eyebrow={where} label="Cerrar caja" tabletWidth={520} title={title} />
        ) : (
          <BackBar
            back="Pagos"
            onBack={() => navigation.goBack()}
            subtitle={where}
            tabletWidth={520}
            title={title}
          />
        )}
      </View>
      <CenteredCard maxWidth={520} style={styles.column}>
        {body}
      </CenteredCard>
      {day === undefined || !askedClose ? null : (
        <DifferenceQuestionSheet
          close={askedClose}
          fetcher={fetcher}
          key={askedClose.id}
          onAnsweredByOther={answeredByOther}
          onClose={() => setAsked(null)}
          onReread={savedAnswer}
          onSaved={answered}
          sentAnswers={sentAnswers}
          title={
            asked?.earlier === true
              ? earlierDifference(askedClose, day.businessDate)
              : summaryDifference(askedClose.differenceCentavos)
          }
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  column: { gap: 0 },
  screen: { paddingHorizontal: spacing.lg },
});
