import {
  createBooking,
  getGetCurrentClientSubscriptionQueryKey,
  getGetSessionQueryKey,
  getListSessionAvailabilityQueryKey,
  joinSessionWaitlist,
  type SessionDetailDto,
} from "@pilates/api-contracts";
import { usePushNotifications } from "@pilates/mobile-core";
import { useQueryClient } from "@tanstack/react-query";
import { randomUUID } from "expo-crypto";
import { useState } from "react";

import { useClientFetcher } from "../client-fetcher";
import { problemMessage } from "./session-detail-copy";
import type { ConfirmedBooking } from "./session-detail-screen";

export type DetailNavigation = {
  goBack: () => void;
  navigate: {
    (screen: "Plans" | "PaymentStatus" | "RegularizePayment"): void;
    (
      screen: "Bookings",
      params: { screen: "MyBookings"; params?: { confirmed: ConfirmedBooking } },
    ): void;
    // M14: the first class card opens «Cómo funciona el estudio» in Perfil.
    (screen: "ProfileTab", params: { screen: "StudioRules"; initial: false }): void;
  };
};

/**
 * The class detail's two actions, «Reservar esta clase» and «Unirme a la
 * lista de espera», with what they leave behind: busy, the line under the
 * button, a class found full, a place on the list.
 */
export function useSessionActions(navigation: DetailNavigation, refetch: () => unknown) {
  const fetcher = useClientFetcher();
  const { offerPermission: offerPushPermission } = usePushNotifications();
  const queryClient = useQueryClient();
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [forcedFull, setForcedFull] = useState(false);
  const [waitlisted, setWaitlisted] = useState(false);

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
            "idempotency-key": randomUUID(),
          },
        },
        fetcher,
      );

      if (response.status === 201) {
        // Item 6: the class, its seats and the week's count read again too,
        // so the class detail never offers it a second time.
        void queryClient.invalidateQueries({ queryKey: getGetSessionQueryKey(detail.id) });
        void queryClient.invalidateQueries({ queryKey: getListSessionAvailabilityQueryKey() });
        await queryClient.invalidateQueries({
          queryKey: getGetCurrentClientSubscriptionQueryKey(),
        });
        offerPushPermission();
        navigation.navigate("Bookings", {
          screen: "MyBookings",
          params: {
            confirmed: {
              bookingId: response.data.id,
              classTypeName: detail.classType.name,
              startsAt: detail.startsAt,
              endsAt: detail.endsAt,
              subscriptionId: response.data.subscriptionId,
            },
          },
        });
        return;
      }

      const code = (response.data as { code?: string }).code;
      if (code === "session_full") {
        setForcedFull(true);
        return;
      }
      setMessage(
        problemMessage(response.data) ?? "No pudimos completar la reserva. Inténtalo de nuevo.",
      );
    } catch {
      setMessage("No pudimos completar la reserva. Inténtalo de nuevo.");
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
            "idempotency-key": randomUUID(),
          },
        },
        fetcher,
      );

      if (response.status === 201) {
        setWaitlisted(true);
        offerPushPermission();
        return;
      }
      const refusal = (response.data as { code?: string }).code;
      if (refusal === "active_waitlist_entry_exists") {
        setWaitlisted(true);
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

  return { book, forcedFull, joinWaitlist, message, submitting, waitlisted };
}
