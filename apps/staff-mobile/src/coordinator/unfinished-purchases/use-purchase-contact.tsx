import type { UnfinishedPurchaseDto } from "@pilates/api-contracts";
import { BrandToast, UndoToast } from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useMemo, useState } from "react";
import { Linking } from "react-native";

import { createAssistantApi } from "../../assistant/assistant-api";
import {
  closeFailedLine,
  ClosePurchaseQuestion,
  useClosePurchase,
} from "../../assistant/close-purchase-question";
import { refreshClientAfterSale } from "../../assistant/refresh-client-after-sale";
import { StaffApiError } from "../../staff-api-error";
import { useStaffFetcher } from "../../staff-fetcher";
import { useStaffRole } from "../../staff-role";
import { firstNameOf } from "../contact-list-copy";
import { createCoordinatorApi } from "../coordinator-api";
import { contactCountQueryKeys } from "../use-contact-count";
import { useContactReturnBanner } from "../use-contact-return-banner";
import { PurchaseSheet } from "./purchase-sheet";

type PurchaseNavigation = {
  navigate: {
    (screen: "PendingPayments"): void;
    (
      tab: "ClientsTab",
      nested: { screen: "ClientOverview"; params: { clientId: string }; initial: false },
    ): void;
  };
};

type Notice = {
  kind: "closed" | "gone" | "marked" | "undo-failed" | "unmarked";
  purchase: UnfinishedPurchaseDto;
};

/** She sent her receipt, or it was closed: trying again changes nothing. */
const leftTheList = (error: unknown): boolean =>
  error instanceof StaffApiError &&
  (error.code === "purchase_intent_not_open" || error.code === "purchase_intent_not_found");

export type PurchaseContact = {
  open: (purchase: UnfinishedPurchaseDto) => void;
  /** The sheets and the notices: render as the last child of the `Screen`. */
  overlay: ReactNode;
};

/**
 * Everything done about an unfinished purchase (booking ADR-0020), for Para
 * contactar and the Coordinator's Inicio: her sheet, «¿Marcar a Brenda como
 * contactada?» back from WhatsApp or a call, «Deshacer», and closing it.
 */
export function usePurchaseContact(
  purchases: readonly UnfinishedPurchaseDto[] | null,
): PurchaseContact {
  const navigation = useNavigation<PurchaseNavigation>();
  const fetcher = useStaffFetcher();
  const queryClient = useQueryClient();
  const reviewsPayments = useStaffRole() === "administrator";
  const api = useMemo(() => createAssistantApi(fetcher), [fetcher]);
  const back = useContactReturnBanner<UnfinishedPurchaseDto>();
  const [openId, setOpenId] = useState<string | null>(null);
  const [marking, setMarking] = useState(false);
  const [markFailed, setMarkFailed] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  // The sheet follows the live list: she leaves it when she leaves the list.
  const open = purchases?.find((item) => item.purchaseIntentId === openId) ?? null;

  // Each person is in one list: leaving this one may bring her to another.
  const refresh = () =>
    Promise.all(
      contactCountQueryKeys().map((queryKey) => queryClient.invalidateQueries({ queryKey })),
    );
  const closing = useClosePurchase(api, {
    onClosed: (purchase) => {
      setNotice({ kind: "closed", purchase });
      void refresh();
      void refreshClientAfterSale(queryClient, purchase.clientId);
    },
    onGone: () => void refresh(),
    onSent: () => void refresh(),
  });

  const shut = () => {
    setOpenId(null);
    setMarkFailed(false);
    closing.forget();
  };
  /** False when it can be tried again. */
  const mark = async (purchase: UnfinishedPurchaseDto): Promise<boolean> => {
    setMarking(true);
    setMarkFailed(false);
    setNotice(null);
    try {
      await createCoordinatorApi(fetcher).markPurchaseContacted(purchase.purchaseIntentId);
      setNotice({ kind: "marked", purchase });
      return true;
    } catch (error) {
      if (!leftTheList(error)) return false;
      setNotice({ kind: "gone", purchase });
      return true;
    } finally {
      setMarking(false);
      void refresh();
    }
  };
  const markFromNotice = async (purchase: UnfinishedPurchaseDto) => {
    back.dismiss();
    if (!(await mark(purchase))) setNotice({ kind: "unmarked", purchase });
  };
  const undo = (purchase: UnfinishedPurchaseDto) => {
    setNotice(null);
    createCoordinatorApi(fetcher)
      .undoPurchaseContacted(purchase.purchaseIntentId)
      .then(
        () => void refresh(),
        (error: unknown) => {
          const gone = leftTheList(error);
          setNotice({ kind: gone ? "gone" : "undo-failed", purchase });
          if (gone) void refresh();
        },
      );
  };

  const banner = back.banner;
  const dismissNotice = () => setNotice(null);
  const overlay = (
    <>
      {open === null ? null : (
        <PurchaseSheet
          closing={closing.busy}
          failure={
            closing.unread
              ? closeFailedLine
              : markFailed
                ? "No pudimos marcarla. Inténtalo de nuevo."
                : null
          }
          marking={marking}
          onClose={shut}
          onClosePurchase={() => {
            setMarkFailed(false);
            void closing.ask(open.clientId).then((read) => {
              if (read) shut();
            });
          }}
          onMark={() => {
            closing.forget();
            void mark(open).then((settled) => {
              if (settled) shut();
              else setMarkFailed(true);
            });
          }}
          onOpenFile={() => {
            shut();
            navigation.navigate("ClientsTab", {
              initial: false,
              params: { clientId: open.clientId },
              screen: "ClientOverview",
            });
          }}
          onReach={(href) => {
            shut();
            setNotice(null);
            back.arm(open);
            void Linking.openURL(href);
          }}
          purchase={open}
        />
      )}
      <ClosePurchaseQuestion
        closing={closing}
        onSent={() => {
          closing.dismiss();
          if (reviewsPayments) navigation.navigate("PendingPayments");
        }}
        reviewsPayments={reviewsPayments}
      />
      {banner === null ? null : (
        <UndoToast
          actionLabel="Marcar"
          actionLook="pill"
          icon="whatsapp"
          onAction={() => void markFromNotice(banner)}
          onExpire={back.dismiss}
          title={`¿Marcar a ${firstNameOf(banner.name)} como contactada?`}
          variant="action"
        />
      )}
      {notice === null ? null : notice.kind === "closed" ? (
        <BrandToast
          onClose={dismissNotice}
          title={`Cerraste la compra de ${notice.purchase.name}. Ya puedes cobrarle.`}
        />
      ) : notice.kind === "gone" ? (
        <BrandToast onClose={dismissNotice} title="Ya no está en la lista." />
      ) : notice.kind === "marked" ? (
        <UndoToast
          onAction={() => undo(notice.purchase)}
          onExpire={dismissNotice}
          title={`Marcaste a ${firstNameOf(notice.purchase.name)} como contactada`}
          variant="action"
        />
      ) : (
        <UndoToast
          actionLabel="Reintentar"
          icon="alert"
          onAction={() => {
            if (notice.kind === "unmarked") void markFromNotice(notice.purchase);
            else undo(notice.purchase);
          }}
          onExpire={dismissNotice}
          title={
            notice.kind === "unmarked" ? "No pudimos marcarla." : "No pudimos deshacer el contacto."
          }
          variant="action"
        />
      )}
    </>
  );

  return {
    open: (purchase) => {
      back.dismiss();
      setNotice(null);
      setOpenId(purchase.purchaseIntentId);
    },
    overlay,
  };
}
