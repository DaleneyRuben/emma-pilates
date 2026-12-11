import {
  logClientContact,
  undoClientContact,
  type LogClientContactDtoOutcome,
  type LoggedClientContactDto,
} from "@pilates/api-contracts";

import { requireStaffSuccess } from "../staff-api-error";

export type ContactLog = {
  outcome: LogClientContactDtoOutcome;
  note?: string;
  /** The «Para contactar» alert it answers; left out from her file. */
  contactAlertId?: string;
};

export type CoordinatorApi = {
  logContact: (clientId: string, contact: ContactLog) => Promise<LoggedClientContactDto>;
  undoContact: (clientId: string, contactId: string) => Promise<void>;
};

// Staff usability 4.1 (E-K04, K07): «Anotar contacto» and its «Deshacer», for
// the Coordinator and the Administrator.
export function createCoordinatorApi(fetcher: typeof globalThis.fetch): CoordinatorApi {
  return {
    async logContact(clientId, { contactAlertId, note, outcome }) {
      // The generated DTO types the nullable note and alert as objects; the
      // API takes strings.
      const body = {
        outcome,
        ...(note === undefined ? {} : { note }),
        ...(contactAlertId === undefined ? {} : { contactAlertId }),
      } as Parameters<typeof logClientContact>[1];
      return requireStaffSuccess(await logClientContact(clientId, body, undefined, fetcher));
    },
    async undoContact(clientId, contactId) {
      requireStaffSuccess(await undoClientContact(clientId, contactId, undefined, fetcher));
    },
  };
}
