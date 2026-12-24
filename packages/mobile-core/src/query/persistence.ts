import AsyncStorage from "@react-native-async-storage/async-storage";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import type { PersistedClient } from "@tanstack/react-query-persist-client";

// ADR-0035: only Session schedules, the Branches they are read by, upcoming Bookings, the Subscription
// summary, and the signed-in Client's own profile may survive offline.
// Keys are the generated request paths, matched exactly, so a sibling such
// as the photo bytes or another Client's record stays out.
const persistableQueryPaths = new Set([
  "/api/v1/branches",
  "/api/v1/sessions",
  "/api/v1/trainer/sessions",
  "/api/v1/bookings",
  "/api/v1/clients/current/subscription",
  "/api/v1/clients/current",
]);

// "2" (audit 1.7.0, cause A): an older cache can hold a server failure kept as an answer.
export const persistedCacheVersion = "2";

export const persistedCacheMaxAgeMilliseconds = 24 * 60 * 60 * 1_000;

export function getPersistedCacheKey(accountId: string): string {
  return `pilates-query:${accountId}`;
}

export function clearPersistedAccountCache(accountId: string): Promise<void> {
  return AsyncStorage.removeItem(getPersistedCacheKey(accountId));
}

export function shouldPersistQuery(queryKey: readonly unknown[]): boolean {
  return typeof queryKey[0] === "string" && persistableQueryPaths.has(queryKey[0]);
}

type PersistableQuery = {
  queryKey: readonly unknown[];
  state: { data?: unknown; dataUpdatedAt: number; status: string };
};

const isFresh = ({ dataUpdatedAt }: { dataUpdatedAt: number }) =>
  Date.now() - dataUpdatedAt < persistedCacheMaxAgeMilliseconds;

/**
 * A read that failed after a good answer keeps that answer, so it is still
 * saved, until the answer itself is a day old (ADR-0035): every save renews
 * the whole cache's own date.
 */
export function keepsPersistableAnswer({ queryKey, state }: PersistableQuery): boolean {
  return (
    state.status !== "pending" &&
    state.data !== undefined &&
    isFresh(state) &&
    shouldPersistQuery(queryKey)
  );
}

// The failure itself is not saved: the next launch starts from the good answer.
function serializeGoodAnswers(client: PersistedClient): string {
  return JSON.stringify({
    ...client,
    clientState: {
      ...client.clientState,
      queries: client.clientState.queries.map((query) => ({
        ...query,
        state: {
          ...query.state,
          error: null,
          errorUpdateCount: 0,
          errorUpdatedAt: 0,
          fetchFailureCount: 0,
          fetchFailureReason: null,
          status: "success",
        },
      })),
    },
  });
}

// The library only knows the age of the last save: an answer can pass its day
// while the app is closed.
export function restoreFreshAnswers(saved: string): PersistedClient {
  const client = JSON.parse(saved) as PersistedClient;
  const queries = client.clientState.queries.filter(({ state }) => isFresh(state));
  return { ...client, clientState: { ...client.clientState, queries } };
}

export function createMobilePersister(accountId: string) {
  return createAsyncStoragePersister({
    deserialize: restoreFreshAnswers,
    key: getPersistedCacheKey(accountId),
    serialize: serializeGoodAnswers,
    storage: AsyncStorage,
  });
}
