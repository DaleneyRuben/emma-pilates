import { deactivateCurrentDevice, registerCurrentDevice } from "@pilates/api-contracts";

import { answerTimeoutMs } from "../api/answered-in-time";
import type { PushPlatform } from "./push-platform";

export type PushRegistrationResult = "registered" | "deactivated" | "undetermined" | "failed";

type PushRegistrationOptions = {
  fetcher: typeof globalThis.fetch;
  installationId: () => Promise<string>;
  now?: () => number;
  platform: PushPlatform;
};

/** Grows with each release, so no registrar trusts what the server took before it. */
let releases = 0;

/** The server hears again from a phone left open for days. */
const refreshMs = 24 * 60 * 60 * 1000;

/**
 * One registration for one signed-in Account. Every trigger may call it: the
 * launch, a new token, her answer, and each return to the app, which iOS also
 * reports after every system question. Only one runs at a time, and what the
 * server already took is not sent again for a day (iPhone test of 1.7.0: about
 * ten requests in thirty seconds).
 */
export function createPushRegistrar(options: PushRegistrationOptions): () => Promise<void> {
  const { now = Date.now } = options;
  let taken: { at: number; releases: number; what: string } | null = null;
  let running: Promise<void> | null = null;
  let askedAgain = false;

  const send = async () => {
    const isTaken = (what: string) =>
      taken !== null &&
      taken.releases === releases &&
      taken.what === what &&
      now() - taken.at < refreshMs;
    await syncPushRegistration({
      ...options,
      isTaken,
      onTaken: (what) => {
        taken = { at: now(), releases, what };
      },
    });
  };
  // A server that never answers must not stop the next attempt.
  const sendInTime = async () => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    await Promise.race([
      send(),
      new Promise<void>((resolve) => {
        timer = setTimeout(resolve, answerTimeoutMs);
      }),
    ]);
    clearTimeout(timer);
  };

  return () => {
    if (running !== null) {
      // The permission or the token may have changed since it started.
      askedAgain = true;
      return running;
    }
    running = (async () => {
      do {
        askedAgain = false;
        await sendInTime();
      } while (askedAgain);
    })().finally(() => {
      running = null;
    });
    return running;
  };
}

// ADR-0025, ADR-0067: a granted installation registers its token for the
// signed-in Account; a denied one stops receiving that Account's pushes. Push
// stays optional, so every failure is reported, never thrown.
export async function syncPushRegistration({
  fetcher,
  installationId,
  isTaken = () => false,
  onTaken = () => undefined,
  platform,
}: Omit<PushRegistrationOptions, "now"> & {
  /** Whether the server already has this answer, so it is not sent again. */
  isTaken?: (what: string) => boolean;
  onTaken?: (what: string) => void;
}): Promise<PushRegistrationResult> {
  try {
    const status = await platform.getPermissionStatus();

    if (status === "undetermined") {
      return "undetermined";
    }

    if (status === "denied") {
      if (isTaken(status)) return "deactivated";
      const response = await deactivateCurrentDevice(
        { installationId: await installationId() },
        undefined,
        fetcher,
      );
      if (response.status === 204) onTaken(status);
      return "deactivated";
    }

    await platform.prepareChannels();
    const device = {
      installationId: await installationId(),
      expoPushToken: await platform.getPushToken(),
      platform: platform.os,
    };
    if (isTaken(device.expoPushToken)) return "registered";
    const response = await registerCurrentDevice(device, undefined, fetcher);
    if (response.status !== 204) return "failed";

    onTaken(device.expoPushToken);
    return "registered";
  } catch {
    return "failed";
  }
}

// ADR-0025: signing out ends this installation's push association before the
// session goes, so a reinstall that keeps the token gets nothing of the Account.
export async function releasePushRegistration({
  fetcher,
  installationId,
}: {
  fetcher: typeof globalThis.fetch;
  installationId: () => Promise<string>;
}): Promise<void> {
  try {
    await deactivateCurrentDevice(
      { installationId: await installationId(), reason: "logout" },
      undefined,
      fetcher,
    );
  } finally {
    // The sign-out may still fail and leave her in: the phone registers again.
    releases += 1;
  }
}
