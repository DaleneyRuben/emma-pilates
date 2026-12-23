import type { LoggedClientContactDto } from "@pilates/api-contracts";
import { UndoToast } from "@pilates/mobile-core";
import { useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import { Linking } from "react-native";

import { useStaffFetcher } from "../staff-fetcher";
import { createCoordinatorApi } from "./coordinator-api";
import { contactLoggedTitle, firstNameOf } from "./contact-list-copy";
import { type ContactTarget, LogContactSheet, refreshClientContacts } from "./log-contact-sheet";
import { useContactReturnBanner } from "./use-contact-return-banner";

export type { ContactTarget } from "./log-contact-sheet";

type Logged = { target: ContactTarget; contact: LoggedClientContactDto };

export type ContactLogging = {
  /** Opens WhatsApp or the call and, back in the app, offers K08. */
  reach: (target: ContactTarget, href: string) => void;
  /** Opens K07 «Anotar contacto» for her. */
  startLog: (target: ContactTarget) => void;
  /** The sheet and the notices: render as the last child of the `Screen`. */
  overlay: ReactNode;
};

/**
 * Every way a contact is logged by hand (design principles §1.4): K08 «¿Anotar
 * el contacto con Carla?» back from WhatsApp or a call, K07 the sheet, and
 * K04 «Contacto anotado · Va a renovar» with «Deshacer». Para contactar, her
 * ficha and her history share it.
 */
export function useContactLogging(): ContactLogging {
  const fetcher = useStaffFetcher();
  const queryClient = useQueryClient();
  const returnBanner = useContactReturnBanner<ContactTarget>();
  const [logging, setLogging] = useState<ContactTarget | null>(null);
  const [logged, setLogged] = useState<Logged | null>(null);
  const [undoFailed, setUndoFailed] = useState<Logged | null>(null);

  const startLog = (target: ContactTarget) => {
    returnBanner.dismiss();
    setLogged(null);
    setUndoFailed(null);
    setLogging(target);
  };
  const undo = (done: Logged) => {
    setLogged(null);
    setUndoFailed(null);
    createCoordinatorApi(fetcher)
      .undoContact(done.target.clientId, done.contact.contactId)
      .then(
        () => refreshClientContacts(queryClient, done.target.clientId),
        () => setUndoFailed(done),
      );
  };

  const banner = returnBanner.banner;
  const overlay = (
    <>
      <LogContactSheet
        onClose={() => setLogging(null)}
        onLogged={(target, contact) => {
          setLogging(null);
          setLogged({ target, contact });
        }}
        target={logging}
      />
      {banner !== null && logging === null ? (
        <UndoToast
          actionLabel="Anotar"
          actionLook="pill"
          icon="whatsapp"
          onAction={() => startLog(banner)}
          onExpire={returnBanner.dismiss}
          title={`¿Anotar el contacto con ${firstNameOf(banner.name)}?`}
          variant="action"
        />
      ) : null}
      {logged !== null ? (
        <UndoToast
          onAction={() => undo(logged)}
          onExpire={() => setLogged(null)}
          title={contactLoggedTitle(logged.contact.outcome)}
          variant="action"
        />
      ) : null}
      {undoFailed !== null ? (
        <UndoToast
          actionLabel="Reintentar"
          icon="alert"
          onAction={() => undo(undoFailed)}
          onExpire={() => setUndoFailed(null)}
          title="No pudimos deshacer el contacto."
          variant="action"
        />
      ) : null}
    </>
  );

  return {
    overlay,
    reach: (target, href) => {
      returnBanner.arm(target);
      void Linking.openURL(href);
    },
    startLog,
  };
}
