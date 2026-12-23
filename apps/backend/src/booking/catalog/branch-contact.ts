import { z } from 'zod';
import type { Prisma } from '../../generated/prisma/client';

// «El estudio» (follow-up 332): how a Client reaches a Branch. The Maps link
// backs «Cómo llegar», the review link the button of «Tu primer mes» (idea 16);
// each WhatsApp number backs «Escríbenos por WhatsApp».
export type BranchWhatsappNumber = { phone: string; label: string | null };
export type BranchContact = {
  mapsUrl: string | null;
  reviewUrl: string | null;
  whatsappNumbers: BranchWhatsappNumber[];
};

export const branchWhatsappNumbersLimit = 5;

const phone = z
  .string()
  .transform((value) => value.replace(/[\s()-]/g, ''))
  .pipe(z.string().regex(/^\+[1-9][0-9]{7,14}$/));

const label = z
  .string()
  .trim()
  .max(40)
  .nullable()
  .optional()
  .transform((value) => (value ? value : null));

const mapsUrl = z
  .string()
  .trim()
  .max(500)
  .nullable()
  .transform((value) => (value ? value : null))
  .refine((value) => value === null || value.startsWith('https://'));

// Google's own addresses and nothing else, so the button of «Tu primer mes»
// never opens another site.
const googleHosts = new Set([
  'g.page',
  'g.co',
  'goo.gl',
  'maps.app.goo.gl',
  'share.google',
  'google.com',
  'www.google.com',
  'google.com.bo',
  'www.google.com.bo',
  'maps.google.com',
  'search.google.com',
]);

const isGoogleLink = (value: string): boolean => {
  if (!URL.canParse(value)) return false;
  const { protocol, host, username, password } = new URL(value);
  return (
    protocol === 'https:' &&
    googleHosts.has(host) &&
    username === '' &&
    password === ''
  );
};

const reviewUrl = z
  .string()
  .trim()
  .max(500)
  .nullable()
  .transform((value) => (value ? value : null))
  .refine((value) => value === null || isGoogleLink(value));

// Omitted fields leave the Branch's contact unchanged.
export const branchContactInput = z.object({
  mapsUrl: mapsUrl.optional(),
  reviewUrl: reviewUrl.optional(),
  whatsappNumbers: z
    .array(z.object({ phone, label }))
    .max(branchWhatsappNumbersLimit)
    .refine(
      (numbers) =>
        new Set(numbers.map((number) => number.phone)).size === numbers.length,
    )
    .optional(),
});

export type BranchContactInput = z.infer<typeof branchContactInput>;

export const branchContactSelect = {
  mapsUrl: true,
  reviewUrl: true,
  whatsappNumbers: {
    where: { archivedAt: null },
    orderBy: [{ displayOrder: 'asc' }, { id: 'asc' }],
    select: { phone: true, label: true },
  },
} satisfies Prisma.BranchSelect;

const sameNumbers = (
  current: BranchWhatsappNumber[],
  next: BranchWhatsappNumber[],
) =>
  current.length === next.length &&
  current.every(
    (number, index) =>
      number.phone === next[index].phone && number.label === next[index].label,
  );

// Archives the live numbers and writes the new list when it changed; returns
// whether it did.
export const replaceWhatsappNumbers = async (
  transaction: Prisma.TransactionClient,
  input: {
    branchId: string;
    current: BranchWhatsappNumber[];
    next: BranchWhatsappNumber[];
    now: Date;
  },
): Promise<boolean> => {
  if (sameNumbers(input.current, input.next)) return false;
  await transaction.branchWhatsappNumber.updateMany({
    where: { branchId: input.branchId, archivedAt: null },
    data: { archivedAt: input.now },
  });
  await transaction.branchWhatsappNumber.createMany({
    data: input.next.map((number, displayOrder) => ({
      branchId: input.branchId,
      phone: number.phone,
      label: number.label,
      displayOrder,
    })),
  });
  return true;
};
