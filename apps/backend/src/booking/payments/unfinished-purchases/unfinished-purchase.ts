import type { ClientPhotoRef } from '../../client/client-photo-of';

const dayMilliseconds = 24 * 60 * 60 * 1_000;

/** She leaves the list three days after her deadline. */
export const listedAfterDeadlineMilliseconds = 3 * dayMilliseconds;

/** «Contactada» keeps her out of «Seguimiento» for seven days. */
export const restAfterContactMilliseconds = 7 * dayMilliseconds;

export type UnfinishedPurchase = {
  purchaseIntentId: string;
  clientId: string;
  name: string;
  photo: ClientPhotoRef;
  phone: string | null;
  classAllowance: number;
  /** What she would pay. The Coordinator sees it too (booking ADR-0020). */
  amountDueCentavos: number;
  /** She uploaded the photo and did not send it. */
  hasReceipt: boolean;
  expiresAt: Date;
  /** Until its deadline it blocks any other sale, and may be closed. */
  open: boolean;
  /** Without a photo, nobody writes to her before the deadline. */
  contactable: boolean;
  /** Closing it frees a founder place. */
  holdsFounderPlace: boolean;
};

/** Who uploaded the photo first; then the deadline that comes sooner. */
export const byUrgency = (
  left: UnfinishedPurchase,
  right: UnfinishedPurchase,
): number =>
  Number(right.hasReceipt) - Number(left.hasReceipt) ||
  left.expiresAt.getTime() - right.expiresAt.getTime();
