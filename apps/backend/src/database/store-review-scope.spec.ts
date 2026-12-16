import {
  acrossStoreReviewWall,
  currentStoreReviewScope,
} from './store-review-scope';

describe('acrossStoreReviewWall (AFT-039)', () => {
  it('runs a worker job without the wall and hands back its result', async () => {
    const seen: string[] = [];
    const job = acrossStoreReviewWall({
      execute: () => {
        seen.push(currentStoreReviewScope());
        return Promise.resolve({ expired: 2 });
      },
    });

    await expect(job.execute()).resolves.toEqual({ expired: 2 });
    expect(seen).toEqual(['all']);
    expect(currentStoreReviewScope()).toBe('real');
  });
});
