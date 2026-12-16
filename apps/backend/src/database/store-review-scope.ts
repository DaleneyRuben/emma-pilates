import { AsyncLocalStorage } from 'node:async_hooks';

// AFT-039: which side of the store-review wall the current work sees.
// - real: the studio as everyone knows it; the review Branch, its rows and
//   the store-review Accounts do not exist. Every request starts here, and so
//   does any work outside a request (the worker, reports).
// - review: only the review Branch and the store-review Accounts. A request
//   signed in with a store-review Account narrows to it.
// - all: no wall, for the store-review seed and its daily job only.
export type StoreReviewScope = 'real' | 'review' | 'all';

type Holder = { scope: StoreReviewScope };

const storage = new AsyncLocalStorage<Holder>();

export const currentStoreReviewScope = (): StoreReviewScope =>
  storage.getStore()?.scope ?? 'real';

// Prisma queries are lazy: they run when awaited, so the work is awaited
// inside the scope rather than handed back unstarted.
export const runInStoreReviewScope = <T>(
  scope: StoreReviewScope,
  work: () => PromiseLike<T> | T,
): Promise<T> => storage.run({ scope }, async () => await work());

// Opens a request's holder in the real scope; authentication may then narrow
// it to the review scope for the rest of the request.
export const openStoreReviewRequestScope = (next: () => void): void =>
  storage.run({ scope: 'real' }, next);

// Called once the request's Account is known. A store-review Account outside
// a request holder would see the real studio, so that refuses instead: the
// wall fails closed both ways.
export const adoptStoreReviewAccount = (storeReview: boolean): void => {
  const holder = storage.getStore();
  if (holder === undefined) {
    if (storeReview) throw new Error('store_review_scope_missing');
    return;
  }
  if (holder.scope === 'all') return;
  holder.scope = storeReview ? 'review' : 'real';
};

// A worker job whose rows belong to whoever owns them, on either side of the
// wall: expiring holds and Purchase Intents, and reminders. Every other
// worker sweep stays in the real scope.
export const acrossStoreReviewWall = <T>(job: {
  execute(): Promise<T>;
}): { execute(): Promise<T> } => ({
  execute: () => runInStoreReviewScope('all', () => job.execute()),
});
