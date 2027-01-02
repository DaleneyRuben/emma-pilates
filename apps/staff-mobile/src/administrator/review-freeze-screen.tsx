import { decideFreeze, useGetFreezeReview } from "@pilates/api-contracts";
import {
  BrandToast,
  DetailPanelContext,
  LoadingState,
  NoticeRow,
  OutlinedButton,
  PrimaryButton,
  QueryFailure,
  Screen,
  spacing,
  surfaces,
  useInDetailPanel,
  Text,
} from "@pilates/mobile-core";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigation } from "@react-navigation/native";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { bodyScroll } from "../ui/card-pieces";
import { useStaffFetcher } from "../staff-fetcher";
import { useStaffRole } from "../staff-role";
import { BackBar } from "../ui/back-bar";
import { useIsTablet } from "../ui/use-is-tablet";
import { freezeDecidedNotice, freezeDecision } from "./freeze-format";
import { FreezeReviewCard } from "./freeze-review-card";
import { RefuseFreezeStep } from "./refuse-freeze-step";
import { FootColumn, FootColumnScrollView } from "../ui/foot-column";

type ReviewNavigation = { goBack: () => void };

type DecisionNotice = { text: string; tone: "decided" | "error" | "info" | "success" };

const generalFailure = "No pudimos guardar la decisión.";

const decisionNotice = (body: unknown): DecisionNotice => {
  const code = (body as { code?: unknown } | null)?.code;
  // E-D09a: a plain aviso, the way on is in the words.
  if (code === "freeze_start_in_past") {
    return { text: "Ya empezó: recházala y dile que pida otra desde mañana.", tone: "info" };
  }
  // E-D09b: the reloaded freeze says who decided it (`freezeDecidedNotice`).
  if (code === "freeze_already_decided") return { text: "", tone: "decided" };
  if (code === "freeze_access_denied") {
    return { text: "No puedes decidir una pausa.", tone: "error" };
  }
  return { text: generalFailure, tone: "error" };
};

/**
 * E9 A + B (owner 2026-11-19): the review ends with «Aprobar»; «Rechazar con
 * un motivo» opens the refusal step on the same screen, and the back arrow
 * returns to the review.
 */
export function ReviewFreezeScreen({
  onDecided,
  route,
}: {
  /** Beside Pausas: its own notice leaves for this one. */
  onDecided?: () => void;
  route: { params: { freezeId: string } };
}) {
  const navigation = useNavigation<ReviewNavigation>();
  const role = useStaffRole();
  const fetcher = useStaffFetcher();
  // D09T keeps a 560 pt column; beside Pausas (D07T) it fills the panel.
  const inPanel = useInDetailPanel();
  const tablet = useIsTablet() && !inPanel;
  const review = useGetFreezeReview(route.params.freezeId, { fetcher });
  const [pending, setPending] = useState<"approved" | "refused" | null>(null);
  const [refusing, setRefusing] = useState(false);
  const [notice, setNotice] = useState<DecisionNotice | null>(null);
  const queryClient = useQueryClient();

  const decide = async (decision: "approved" | "refused", refusalReason?: string) => {
    setPending(decision);
    setNotice(null);
    try {
      const body = refusalReason === undefined ? { decision } : { decision, refusalReason };
      const response = await decideFreeze(route.params.freezeId, body, undefined, fetcher);
      if (response.status === 200) onDecided?.();
      setNotice(
        response.status === 200
          ? { text: "La clienta ya fue avisada.", tone: "success" }
          : decisionNotice(response.data),
      );
      await queryClient.invalidateQueries();
    } catch {
      setNotice({ text: generalFailure, tone: "error" });
    } finally {
      setPending(null);
    }
  };

  const back = () => {
    if (refusing) {
      setRefusing(false);
      setNotice(null);
    } else navigation.goBack();
  };
  const header = <BackBar column onBack={back} title="Revisar pausa" />;
  if (review.isPending) {
    return (
      <Screen style={styles.screen}>
        {header}
        <LoadingState label="Cargando pausa" />
      </Screen>
    );
  }
  if (review.isError || review.data.status !== 200) {
    return (
      <Screen style={styles.screen}>
        {header}
        <QueryFailure label="No pudimos cargar la pausa." onRetry={() => void review.refetch()} />
      </Screen>
    );
  }
  const freeze = review.data.data;
  const firstName = freeze.clientName.trim().split(/\s+/)[0] ?? freeze.clientName;
  const requested = freeze.state === "requested";
  // Audit V05-02: nothing to approve until its payment is solved.
  const held = requested && freeze.paymentHeld === true;
  // E-D09b, E-D09b4: decided elsewhere, the notice replaces the decision card.
  const decidedElsewhere = notice?.tone === "decided" ? freezeDecidedNotice(freeze) : undefined;
  const decision = decidedElsewhere === undefined ? freezeDecision(freeze) : undefined;
  const error =
    notice?.tone === "error" ? (
      <View accessibilityLabel={notice.text} accessibilityRole="alert">
        {/* E-D09b2, E-D09b3: errors are red (§7b). */}
        <NoticeRow bordered danger message={notice.text} testID="review-freeze-error" />
      </View>
    ) : notice?.tone === "info" ? (
      <NoticeRow bordered message={notice.text} testID="review-freeze-error" />
    ) : decidedElsewhere !== undefined ? (
      <NoticeRow
        bordered
        icon={freeze.state === "refused" || freeze.state === "withdrawn" ? "info" : "check"}
        message={decidedElsewhere.reason ?? decidedElsewhere.line}
        soft
        strong={decidedElsewhere.reason === undefined}
        testID="review-freeze-decided"
        title={decidedElsewhere.reason === undefined ? undefined : decidedElsewhere.line}
      />
    ) : null;
  const toast =
    notice?.tone === "success" ? (
      <BrandToast onClose={() => navigation.goBack()} title={notice.text} />
    ) : null;

  if (refusing && requested && notice?.tone !== "success") {
    return (
      <Screen style={styles.screen}>
        <FootColumn style={[styles.column, tablet && styles.tablet]}>
          <RefuseFreezeStep
            busy={pending === "refused"}
            error={error}
            firstName={firstName}
            header={
              // Beside the list too: the list is not the way back to the review.
              <DetailPanelContext.Provider value={false}>
                <BackBar
                  back="Revisar pausa"
                  // The step fills the panel, so its title starts at the panel's edge.
                  column={!inPanel}
                  onBack={back}
                  title="Rechazar pausa"
                />
              </DetailPanelContext.Provider>
            }
            onRefuse={(refusalReason) => void decide("refused", refusalReason)}
          />
        </FootColumn>
      </Screen>
    );
  }

  const deciding = requested && notice?.tone !== "success";
  return (
    <Screen style={styles.screen}>
      <FootColumn style={[styles.column, tablet && styles.tablet]}>
        {header}
        <FootColumnScrollView contentContainerStyle={bodyScroll.content} style={bodyScroll.scroll}>
          <FreezeReviewCard
            freeze={freeze}
            refusalReasonShown={decidedElsewhere?.reason === undefined}
          />
          {held ? (
            <NoticeRow
              icon="info"
              message={
                role === "administrator"
                  ? "Hay un pago por regularizar. Resuélvelo antes de aprobar la pausa."
                  : "Hay un pago por regularizar. Lo resuelve Administración."
              }
            />
          ) : (
            error
          )}
          {decision === undefined ? null : (
            <View style={styles.decision} testID="review-freeze-decision">
              <Text variant="cuerpo">{decision}</Text>
            </View>
          )}
          {/* Redesign (rule 27): the actions end the content, no footer panel. */}
          {deciding ? (
            <View style={bodyScroll.end}>
              {held ? null : (
                <PrimaryButton
                  busy={pending === "approved"}
                  disabled={pending !== null}
                  label="Aprobar"
                  onPress={() => void decide("approved")}
                />
              )}
              <OutlinedButton
                disabled={pending !== null}
                label="Rechazar con un motivo"
                onPress={() => {
                  setNotice(null);
                  setRefusing(true);
                }}
                tone="error"
              />
            </View>
          ) : null}
        </FootColumnScrollView>
      </FootColumn>
      {toast}
    </Screen>
  );
}

const styles = StyleSheet.create({
  // iPad: the review keeps a phone-like column instead of stretching.
  column: { alignSelf: "center", flex: 1, width: "100%" },
  // E-D10: who decided and when, sharing the line of the facts over it.
  decision: { ...surfaces.card, paddingVertical: spacing.md },
  screen: { paddingHorizontal: spacing.lg },
  tablet: { maxWidth: 560 },
});
