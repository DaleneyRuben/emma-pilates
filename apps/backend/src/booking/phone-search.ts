import { Prisma } from '../generated/prisma/client';
import { containsPattern } from './search-pattern';

const writtenAsAPhone = /^\+?[\d\s().-]*\d[\d\s().-]*$/;
const boliviaCode = /^591(?=\d{8}$)/;

// A phone is found however it is written: with other spaces or signs, and with
// or without «+» or 591, also one saved before the numbers had one shape. A
// query with a letter in it is no phone, and matches as typed.
export const phoneMatches = (phone: Prisma.Sql, query: string): Prisma.Sql => {
  const asTyped = Prisma.sql`${phone} ILIKE ${containsPattern(query)}`;
  if (!writtenAsAPhone.test(query.trim())) return asTyped;
  const digits = query.replace(/\D/g, '').replace(boliviaCode, '');
  return Prisma.sql`(${asTyped}
    OR regexp_replace(${phone}, '[^0-9]', '', 'g') LIKE ${`%${digits}%`})`;
};
