import {
  createBooking,
  getGetCurrentClientSubscriptionQueryKey,
  getGetSessionQueryKey,
  getListSessionAvailabilityQueryKey,
  getListUpcomingBookingsQueryKey,
  getSession,
  joinSessionWaitlist,
  leaveWaitlist,
  type SessionDetailDto,
  useListUpcomingBookings,
} from "@pilates/api-contracts";
import { usePushNotifications } from "@pilates/mobile-core";
import { useQueryClient } from "@tanstack/react-query";
import { randomUUID } from "expo-crypto";
import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useRef, useState } from "react";

import { useClientFetcher } from "../client-fetcher";
import { actionFailure } from "./action-failure";
import { readAfterBooking } from "./after-booking";
import { blocksBooking } from "./blocked-footer";
import { placeIsHersLine } from "./booking-rejection-copy";
import { classCancelledLine, classStartedLine, problemMessage } from "./session-detail-copy";
import type { MovingBooking } from "./same-day-alternatives";
import type { ConfirmedBooking } from "./session-detail-screen";

const leaveFailure = "No pudimos sacarte de la lista de espera. Inténtalo de nuevo.";
/** C04k (owner, follow-up 337c): a failure a retry may fix, with Reservar still on. */
const bookingFailure = "No pudimos reservar. Revisa tu conexión e inténtalo otra vez.";

export type DetailNavigation = {
  goBack: () => void;
  navigate: {
    (screen: "Plans" | "PaymentStatus" | "RegularizePayment"): void;
    (
      screen: "Bookings",
      params: { screen: "MyBookings"; params?: { confirmed: ConfirmedBooking } },
    ): void;
    // Idea 14: from the late-cancel sheet, over the class in this same tab.
    (screen: "Reschedule", params: { booking: MovingBooking }): void;
    // M14: the first class card opens «Cómo funciona el estudio» in Perfil.
    (screen: "ProfileTab", params: { screen: "StudioRules"; initial: false }): void;
  };
};

/** Not an answer from the API itself, so the command may have got through. */
const unanswered = (status: number) => status >= 500;

/** What this screen did to her waitlist entry; null until she joins or leaves here. */
type LocalEntry = { kind: "joined"; id?: string } | { kind: "left" } | null;

/**
 * The class detail's actions, «Reservar esta clase», «Unirme a la lista de
 * espera» and «Salir de la lista de espera», with what they leave behind:
 * busy, the notice over the button, a class found full, a place on the list.
 * Plan option (a) for C04g: the entry comes from the join's answer, or from
 * Mis reservas' list when the detail opens again (no DTO field, BG-14).
 */
export function useSessionActions(
  navigation: DetailNavigation,
  refetch: () => unknown,
  sessionId: string,
  /** Her plan as the screen read it; a refusal holds while it stays the same. */
  plan: unknown,
) {
  const fetcher = useClientFetcher();
  const { offerPermission: offerPushPermission } = usePushNotifications();
  const queryClient = useQueryClient();
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  // Said in the neutral ink over her booking: nothing failed.
  const [notice, setNotice] = useState<string | null>(null);
  // Follow-up 337h (C04k2–C04k8): a refusal a retry cannot fix blocks the class.
  // `plan` is the read it was refused against: a changed plan ends it.
  const [refusal, setRefusal] = useState<{ code: string; plan: unknown; reason: string } | null>(
    null,
  );
  // Review of PR 455: back from where its button led (a plan bought, another
  // day chosen), the class is read afresh instead of keeping the refusal.
  useFocusEffect(useCallback(() => setRefusal(null), []));
  const [forcedFull, setForcedFull] = useState(false);
  const [local, setLocal] = useState<LocalEntry>(null);
  // ADR-0060: one key per intended action. It is kept only while its answer is
  // unknown, so a retry replays the booking the first try may have made.
  const attempt = useRef<{ action: "book" | "join"; key: string } | null>(null);
  const keyFor = (action: "book" | "join"): string => {
    if (attempt.current?.action !== action) attempt.current = { action, key: randomUUID() };
    return attempt.current.key;
  };
  const forgetAttempt = () => {
    attempt.current = null;
  };
  const upcoming = useListUpcomingBookings({ fetcher, query: { refetchOnMount: "always" } });
  const listedEntry =
    upcoming.data?.status === 200
      ? upcoming.data.data.find((item) => item.kind === "waitlist" && item.sessionId === sessionId)
          ?.waitlistEntryId
      : undefined;
  const waitlisted = local === null ? listedEntry !== undefined : local.kind === "joined";
  const waitlistEntryId =
    local === null ? listedEntry : local.kind === "joined" ? (local.id ?? listedEntry) : undefined;
  const refreshUpcoming = () =>
    queryClient.invalidateQueries({ queryKey: getListUpcomingBookingsQueryKey() });

  /**
   * `booking_access_denied` is the server's one word for a class that started
   * and for one the studio cancelled; only a cancelled class is not found.
   */
  const refuseClosedClass = async (detail: SessionDetailDto, code: string) => {
    const read = await getSession(detail.id, undefined, fetcher);
    const status: number = read.status;
    // Without that answer there is no telling which of the two it is.
    if (status !== 200 && status !== 404) throw new Error("session_unread");
    const reason = status === 404 ? classCancelledLine : classStartedLine;
    setRefusal({ code, plan, reason });
    void queryClient.invalidateQueries({ queryKey: getListSessionAvailabilityQueryKey() });
  };

  const book = async (detail: SessionDetailDto) => {
    setSubmitting(true);
    setMessage(null);
    try {
      const response = await createBooking(
        detail.id,
        {},
        {
          headers: {
            "Content-Type": "application/json",
            "idempotency-key": keyFor("book"),
          },
        },
        fetcher,
      );
      if (!unanswered(response.status)) forgetAttempt();

      if (response.status === 201) {
        const after = await readAfterBooking(queryClient, fetcher, response.data.id);
        after.show();
        navigation.navigate("Bookings", {
          screen: "MyBookings",
          params: {
            confirmed: {
              bookingId: response.data.id,
              classTypeName: detail.classType.name,
              startsAt: detail.startsAt,
              endsAt: detail.endsAt,
              subscriptionId: response.data.subscriptionId,
              ...(after.firstClass ? { firstClass: true } : {}),
            },
          },
        });
        // The welcome sheet offers it once it has closed.
        if (!after.firstClass) offerPushPermission();
        // Item 6: the class and its seats are read again too, with the button
        // busy until then, so the detail never offers it a second time.
        void queryClient.invalidateQueries({ queryKey: getListSessionAvailabilityQueryKey() });
        await queryClient.invalidateQueries({ queryKey: getGetSessionQueryKey(detail.id) });
        return;
      }

      const code = (response.data as { code?: string }).code;
      if (code === "session_full") {
        setForcedFull(true);
        return;
      }
      // Follow-up 337d: another class at that time; reading the class again
      // brings that booking (C04q) instead of a notice of its own.
      if (code === "booking_overlap") {
        void refreshUpcoming();
        void refetch();
        return;
      }
      if (code === "booking_access_denied") {
        await refuseClosedClass(detail, code);
        return;
      }
      const reason = problemMessage(response.data);
      if (code !== undefined && reason !== null && blocksBooking(code)) {
        setRefusal({ code, plan, reason });
        // Stale, not re-read now: the next screen that shows her plan (Elige
        // tu plan, Mi plan) reads it again, and that read ends the refusal.
        void queryClient.invalidateQueries({
          queryKey: getGetCurrentClientSubscriptionQueryKey(),
          refetchType: "none",
        });
        return;
      }
      setMessage(reason ?? bookingFailure);
    } catch {
      setMessage(bookingFailure);
    } finally {
      setSubmitting(false);
    }
  };

  const joinWaitlist = async (detail: SessionDetailDto) => {
    setSubmitting(true);
    setMessage(null);
    try {
      const response = await joinSessionWaitlist(
        detail.id,
        {},
        {
          headers: {
            "Content-Type": "application/json",
            "idempotency-key": keyFor("join"),
          },
        },
        fetcher,
      );
      if (!unanswered(response.status)) forgetAttempt();

      if (response.status === 201) {
        setLocal({ kind: "joined", id: response.data.id });
        void refreshUpcoming();
        offerPushPermission();
        return;
      }
      const refusal = (response.data as { code?: string }).code;
      if (refusal === "active_waitlist_entry_exists") {
        // Already on it elsewhere: Mis reservas' list names the entry to leave.
        setLocal({ kind: "joined" });
        void refreshUpcoming();
        return;
      }
      if (refusal === "booking_access_denied") {
        await refuseClosedClass(detail, refusal);
        return;
      }
      // E6: a place freed up; read the class again so it offers the booking.
      if (refusal === "session_has_capacity") {
        setForcedFull(false);
        void refetch();
      }
      setMessage(
        problemMessage(response.data) ??
          "No pudimos anotarte en la lista de espera. Inténtalo de nuevo.",
      );
    } catch {
      setMessage("No pudimos anotarte en la lista de espera. Inténtalo de nuevo.");
    } finally {
      setSubmitting(false);
    }
  };

  /**
   * V02-08: the entry was closed before she left it, most likely because a
   * place freed up and is hers. The class, read again, says which.
   */
  const showClosedEntry = async () => {
    const read = await getSession(sessionId, undefined, fetcher);
    forgetAttempt();
    setLocal({ kind: "left" });
    void refreshUpcoming();
    if ((read.status as number) === 404) {
      setRefusal({ code: "booking_access_denied", plan, reason: classCancelledLine });
      return;
    }
    queryClient.setQueryData(getGetSessionQueryKey(sessionId), read);
    if (read.data.yourBooking?.relation !== "this_class") return;
    setNotice(placeIsHersLine);
    void queryClient.invalidateQueries({ queryKey: getGetCurrentClientSubscriptionQueryKey() });
  };

  const leaveWaitlistEntry = async () => {
    if (waitlistEntryId === undefined || submitting) return;
    setSubmitting(true);
    setMessage(null);
    try {
      const response = await leaveWaitlist(waitlistEntryId, undefined, fetcher);
      if (response.status === 204) {
        // Joining again is a new entry, not a replay of the one she just left.
        forgetAttempt();
        setLocal({ kind: "left" });
        void refreshUpcoming();
        void refetch();
        return;
      }
      if ((response.data as { code?: string } | undefined)?.code === "waitlist_entry_not_active") {
        await showClosedEntry();
        return;
      }
      setMessage(leaveFailure);
    } catch (error) {
      setMessage(actionFailure("No pudimos sacarte de la lista de espera.", error));
    } finally {
      setSubmitting(false);
    }
  };

  return {
    book,
    canLeaveWaitlist: waitlistEntryId !== undefined,
    forcedFull,
    joinWaitlist,
    leaveWaitlist: leaveWaitlistEntry,
    message,
    notice,
    refusal,
    /** Her booking here is cancelled: booking again is a new Booking, not a replay of it. */
    startOver: () => {
      forgetAttempt();
      setNotice(null);
    },
    submitting,
    waitlisted,
  };
}
