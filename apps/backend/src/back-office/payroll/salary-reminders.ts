import type { PrismaClient } from '../../generated/prisma/client';
import { dateTriggeredPushInstant } from '../../notifications/date-triggered-push';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import { addCivilDays, boliviaDate } from '../../time/bolivia-time';
import { bolivianosText } from './pay-line-detail';
import { civilText, monthOf } from './pay-period';
import { approvableOn } from './pay-statement-rows';
import { monthName } from './salary-notices';

// A worker that was down for a few days still says a waiting statement
// opened, but an old one never comes back as news.
const readyLookbackDays = 7;

const administratorAccounts = (prisma: PrismaClient) =>
  prisma.account.findMany({
    where: {
      deletedAt: null,
      disabledAt: null,
      staffMember: { role: 'ADMINISTRATOR', deletedAt: null },
    },
    select: { id: true },
  });

const peopleText = (count: number) =>
  count === 1 ? 'Hay 1 persona por pagar.' : `Hay ${count} personas por pagar.`;

// Owner, 2026-11-28 (staff payments): two notices for the Administrator,
// each at 09:00 in Bolivia and once per business event (ADR-0024).
// `salaries_due` on the 1st: how many people the month before still owes and
// can be paid. `salary_ready`: a statement that waited past its period (the
// Coordinator's renewal week) can now be paid.
export const createSalaryReminders = (
  prisma: PrismaClient,
  dependencies: { now: () => Date; record: NotificationRecorder },
) => ({
  execute: async () => {
    const instant = dependencies.now();
    const occurredAt = dateTriggeredPushInstant(instant);
    if (occurredAt === null) return { due: 0, ready: 0 };
    const today = boliviaDate(instant);
    const thisMonth = monthOf(today);
    const lastMonth = monthOf(addCivilDays(thisMonth, -1));
    const drafts = await prisma.payStatement.findMany({
      where: {
        state: 'DRAFT',
        deletedAt: null,
        periodStart: { gte: addCivilDays(lastMonth, -366), lt: thisMonth },
      },
      select: {
        id: true,
        staffMemberId: true,
        periodStart: true,
        periodEnd: true,
        totalCentavos: true,
        staffMember: { select: { name: true, role: true } },
      },
    });
    const administrators = await administratorAccounts(prisma);
    let due = 0;
    let ready = 0;

    const owed = new Set(
      drafts
        .filter(
          (draft) =>
            draft.periodStart >= lastMonth && approvableOn(draft) <= today,
        )
        .map((draft) => draft.staffMemberId),
    );
    if (today.getUTCDate() === 1 && owed.size > 0) {
      await prisma.$transaction(async (transaction) => {
        for (const account of administrators) {
          await dependencies.record(transaction, {
            accountId: account.id,
            category: 'reminder',
            type: 'salaries_due',
            businessEventKey: `salaries-due:${civilText(lastMonth).slice(0, 7)}`,
            title: `Sueldos de ${monthName(lastMonth)} por pagar`,
            message: `${peopleText(owed.size)} Toca para ver cuánto le toca a cada una.`,
            destination: { type: 'staff_pay', id: null },
            occurredAt,
          });
          due += 1;
        }
      });
    }

    const opened = drafts.filter((draft) => {
      const opens = approvableOn(draft);
      return (
        opens > draft.periodEnd &&
        opens <= today &&
        opens >= addCivilDays(today, -readyLookbackDays)
      );
    });
    for (const draft of opened) {
      await prisma.$transaction(async (transaction) => {
        for (const account of administrators) {
          await dependencies.record(transaction, {
            accountId: account.id,
            category: 'reminder',
            type: 'salary_ready',
            businessEventKey: `salary-ready:${draft.id}`,
            title: `Ya puedes pagarle a ${draft.staffMember.name.split(' ')[0]}`,
            message: `Su sueldo de ${monthName(draft.periodStart)} está listo: ${bolivianosText(draft.totalCentavos)}.`,
            destination: { type: 'staff_pay_statement', id: draft.id },
            occurredAt,
          });
          ready += 1;
        }
      });
    }
    return { due, ready };
  },
});
