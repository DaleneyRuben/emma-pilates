import { onlineManager } from "@tanstack/react-query";
import * as SecureStore from "expo-secure-store";

import { AuthenticationApiError } from "./authentication-api";

type SecureStorage = {
  deleteItemAsync: (key: string) => Promise<void>;
  getItemAsync: (key: string) => Promise<string | null>;
  setItemAsync: (key: string, value: string) => Promise<void>;
};

const minute = 60 * 1_000;
const day = 24 * 60 * minute;

// ADR-0029, per address: one email a minute, five in a rolling hour, ten in a
// rolling day. The server applies them in silence, as saying so would tell
// which addresses have an account.
const limits = [
  { allowed: 1, limit: "minute", window: minute },
  { allowed: 5, limit: "longer", window: 60 * minute },
  { allowed: 10, limit: "longer", window: day },
] as const;

export type EmailWait = {
  /** «longer» when the hour's or the day's limit is what holds. */
  limit: "longer" | "minute";
  seconds: number;
};

export type EmailRequestLog = {
  /** Reads what earlier launches kept, once. */
  load: () => Promise<void>;
  /** Makes a request that emails `email`, and counts it when it may have. */
  send: <Answer>(email: string, request: () => Promise<Answer>) => Promise<Answer>;
  /** What is left before `email` can get another one. Reads the clock: never while rendering. */
  wait: (email: string) => EmailWait | null;
};

type Requests = Record<string, number[]>;

/** The server's own form of an address. */
export const normalizedEmail = (email: string) => email.trim().toLowerCase();

// The phone's words for a connection that was never made, in English on
// Android and in the phone's language on iOS. Any other lost request may have
// reached the server.
const neverConnected =
  /unable to resolve host|failed to connect|connection refused|could not connect|hostname could not be found|appears to be offline|conectar (con el|al) servidor|nombre de host|conexión a internet/i;

function mayHaveSent(error: unknown, offline: boolean): boolean {
  // A gateway that gave up says nothing of the server; any other status is an answer.
  if (error instanceof AuthenticationApiError) return [502, 504].includes(error.status);
  return !offline && !(error instanceof Error && neverConnected.test(error.message));
}

function parse(value: string | null): Requests {
  if (value === null) return {};
  try {
    return Object.fromEntries(
      Object.entries((JSON.parse(value) ?? {}) as Record<string, unknown>).filter(
        (entry): entry is [string, number[]] =>
          Array.isArray(entry[1]) && entry[1].every((time) => typeof time === "number"),
      ),
    );
  } catch {
    return {};
  }
}

function lastDay(requests: Requests): Requests {
  const since = Date.now() - day;
  return Object.fromEntries(
    Object.entries(requests)
      .map(([email, times]) => [email, times.filter((time) => time > since)] as const)
      .filter(([, times]) => times.length > 0),
  );
}

/**
 * V03-24: when this phone asked for each address's registration emails, kept
 * for a day and across launches. It is the same for every address, so it
 * tells nothing about any. A storage failure only costs what was remembered.
 */
export function createEmailRequestLog(
  storage?: SecureStorage,
  namespace = "client",
): EmailRequestLog {
  const key = `${namespace}.email-requests`;
  let requests: Requests = {};
  let loading: Promise<void> | null = null;

  async function read() {
    try {
      const value = (await storage?.getItemAsync(key)) ?? null;
      const stored = parse(value);
      for (const [email, times] of Object.entries(stored)) {
        requests[email] = [...times, ...(requests[email] ?? [])];
      }
      // A day later the address leaves the phone, though nothing else is asked for.
      requests = lastDay(requests);
      if (value !== null && value !== JSON.stringify(requests)) await store();
    } catch {
      // This launch counts from here.
    }
  }

  async function store() {
    try {
      if (Object.keys(requests).length === 0) await storage?.deleteItemAsync(key);
      else await storage?.setItemAsync(key, JSON.stringify(requests));
    } catch {
      // The count still holds in memory for this launch.
    }
  }

  const load = () => (loading ??= read());

  async function save() {
    // Never over what an earlier launch left and is still being read.
    await load();
    requests = lastDay(requests);
    await store();
  }

  function count(email: string) {
    const address = normalizedEmail(email);
    requests[address] = [...(requests[address] ?? []), Date.now()];
    void save();
  }

  return {
    load,
    async send(email, request) {
      const offline = !onlineManager.isOnline();
      try {
        const answer = await request();
        count(email);
        return answer;
      } catch (error) {
        if (mayHaveSent(error, offline)) count(email);
        throw error;
      }
    },
    wait(email) {
      const now = Date.now();
      const times = (requests[normalizedEmail(email)] ?? [])
        .filter((time) => time <= now)
        .sort((left, right) => left - right);
      let longest: EmailWait | null = null;
      for (const { allowed, limit, window } of limits) {
        const recent = times.filter((time) => time > now - window);
        const leaving = recent[recent.length - allowed];
        if (leaving === undefined) continue;
        const seconds = Math.ceil((leaving + window - now) / 1_000);
        if (longest === null || seconds > longest.seconds) longest = { limit, seconds };
      }
      return longest;
    },
  };
}

export function createNativeEmailRequestLog(namespace: "client") {
  return createEmailRequestLog(SecureStore, namespace);
}
