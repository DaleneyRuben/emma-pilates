import { useRemoveNotification, useRestoreNotification } from "@pilates/api-contracts";
import { useRef, useState, type ReactNode } from "react";

import { UndoToast } from "../ui/undo-toast";

/**
 * Walkthrough n.º 10 (C19c, C19d, E-F15), shared by both apps' inboxes: a
 * removed notification leaves the list at once and the server hides it
 * (nothing is deleted); «Notificación borrada» offers «Deshacer» for a few
 * seconds, which brings it back.
 */
export function useNotificationRemoval({
  fetcher,
  onChanged,
}: {
  fetcher: typeof globalThis.fetch;
  /** Refreshes the list and the unread count after the server answered. */
  onChanged: () => void;
}): {
  isRemoved: (notificationId: string) => boolean;
  remove: (notificationId: string) => void;
  toast: ReactNode;
} {
  const [removed, setRemoved] = useState<ReadonlySet<string>>(new Set());
  const [last, setLast] = useState<string | null>(null);
  const unhide = (notificationId: string) =>
    setRemoved((current) => {
      const next = new Set(current);
      next.delete(notificationId);
      return next;
    });
  const putBack = (notificationId: string) => {
    unhide(notificationId);
    setLast((current) => (current === notificationId ? null : current));
  };
  const removal = useRemoveNotification({
    fetcher,
    mutation: {
      onError: (_error, { notificationId }) => putBack(notificationId),
      // 2-181: the generated client resolves a refusal and a 500 too.
      onSuccess: (response, { notificationId }) => {
        const status: number = response.status;
        if (status >= 400) putBack(notificationId);
        onChanged();
      },
    },
  });
  const restoration = useRestoreNotification({
    fetcher,
    mutation: { onSettled: onChanged },
  });

  // Each delete still on its way, so an undo waits for it: a restore that
  // reached the server first would be undone by the delete (review).
  const pending = useRef(new Map<string, Promise<unknown>>());
  const remove = (notificationId: string) => {
    setRemoved((current) => new Set(current).add(notificationId));
    setLast(notificationId);
    const request = removal
      .mutateAsync({ notificationId })
      .catch(() => undefined)
      .finally(() => pending.current.delete(notificationId));
    pending.current.set(notificationId, request);
  };
  const undo = () => {
    if (last === null) return;
    const notificationId = last;
    unhide(notificationId);
    setLast(null);
    void (pending.current.get(notificationId) ?? Promise.resolve()).then(() =>
      restoration.mutate({ notificationId }),
    );
  };

  return {
    isRemoved: (notificationId) => removed.has(notificationId),
    remove,
    toast:
      last === null ? null : (
        <UndoToast
          icon="trash"
          key={last}
          onAction={undo}
          onExpire={() => setLast(null)}
          title="Notificación borrada"
        />
      ),
  };
}
