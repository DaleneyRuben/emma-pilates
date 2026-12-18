import {
  getGetCurrentClientProfileQueryKey,
  updateCurrentClientProfile,
  type ClientProfileDto,
} from "@pilates/api-contracts";
import {
  BrandToast,
  parseStoredPhone,
  phoneProblem,
  PhonePromptSheet,
  storedPhone,
  useTransientNotice,
  type PhoneValue,
} from "@pilates/mobile-core";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { useClientFetcher } from "../client-fetcher";

// «Ahora no» holds for this app session and this Client; the next launch,
// or another Client signing in, asks again.
let snoozedClientId: string | null = null;

/** Spec seam: a new app session. */
export function resetPhonePrompt() {
  snoozedClientId = null;
}

/** Whether her stored mobile is missing or no longer valid (follow-up 254). */
export function needsPhone(stored: string | null | undefined): boolean {
  if (stored === null || stored === undefined || stored.trim() === "") return true;
  const start = parseStoredPhone(stored);
  return phoneProblem(start.country, start.digits) !== null;
}

/**
 * Design follow-up 254 § 1 (walkthrough 2 n.º 34, option A): a Client without
 * a valid mobile, registered before the phone rule, is asked for one in a
 * sheet over Inicio. It never blocks booking.
 */
export function PhonePrompt({ client }: { client: ClientProfileDto }) {
  const [open, setOpen] = useState(snoozedClientId !== client.id);
  return (
    <PhoneSheet
      client={client}
      onClose={() => setOpen(false)}
      onLater={() => {
        snoozedClientId = client.id;
      }}
      open={open}
    />
  );
}

/**
 * The «Agrega tu celular» sheet itself (C02h), also opened by «Avísame» on
 * the coming-soon pages (follow-up 338b, C08m3). onClose follows both «Ahora
 * no» and a saved mobile.
 */
export function PhoneSheet({
  client,
  onClose,
  onDismissed,
  onLater,
  open,
}: {
  client: ClientProfileDto;
  onClose: () => void;
  /** It has left the screen, so another sheet may open. */
  onDismissed?: () => void;
  onLater?: () => void;
  open: boolean;
}) {
  const fetcher = useClientFetcher();
  const queryClient = useQueryClient();
  const stored = client.phone ?? null;
  const start = parseStoredPhone(stored);
  const missing = stored === null || stored.trim() === "";
  const needed = needsPhone(stored);
  const [phone, setPhone] = useState<PhoneValue>(start);
  // E1: «Agrega tu celular» opens without an error; it shows once she types or
  // saves. C02h2: «Revisa tu celular» has no paragraph, so the error shows at once.
  const [touched, setTouched] = useState(!missing);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [saved, setSaved] = useState(false);
  // C02h4: the brief notice leaves on its own after a few seconds.
  const savedNotice = useTransientNotice(saved ? "Celular guardado" : undefined, 5_000, () =>
    setSaved(false),
  );

  const problem = touched ? phoneProblem(phone.country, phone.digits) : null;

  const later = () => {
    onLater?.();
    onClose();
  };

  const save = async () => {
    setTouched(true);
    if (phoneProblem(phone.country, phone.digits) !== null) return;
    setBusy(true);
    setFailed(false);
    try {
      const response = await updateCurrentClientProfile(
        { name: client.name, phone: storedPhone(phone.country, phone.digits) },
        { headers: { "Content-Type": "application/json" } },
        fetcher,
      );
      if (response.status !== 200) {
        setFailed(true);
        return;
      }
      queryClient.setQueryData(getGetCurrentClientProfileQueryKey(), response);
      onClose();
      setSaved(true);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PhonePromptSheet
        busy={busy}
        error={problem}
        failed={failed}
        missing={missing}
        onChange={(next) => {
          setPhone(next);
          setTouched(true);
        }}
        onDismissed={onDismissed}
        onLater={later}
        onSave={() => void save()}
        value={phone}
        // A refetch that brings a valid number (saved elsewhere) closes it.
        visible={open && needed}
      />
      {savedNotice === null ? null : <BrandToast brief title={savedNotice} />}
    </>
  );
}
