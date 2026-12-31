import type { PrismaClient } from '../../generated/prisma/client';
import { dateTriggeredPushInstant } from '../../notifications/date-triggered-push';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import { addCivilDays, boliviaDate } from '../../time/bolivia-time';
import { bolivianosText } from './pay-line-detail';
import { civilText } from './pay-period';
import {
  monthName,
  payPeriodLabel,
  payPeriodShape,
  type PayPeriodShape,
} from './pay-period-label';
import { approvableOn, lineKinds, paidRoleOf } from './pay-statement-rows';

// A worker that was down for a few days still says a waiting statement
// opened, but an old one never comes back as news.
const readyLookbackDays = 7;

const holds: string[] = [
  lineKinds.attendance_pending,
  lineKinds.attendance_in_review,
];

const administratorAccounts = (prisma: PrismaClient) =>
  prisma.account.findMany({
    where: {
      deletedAt: null,
      disabledAt: null,
      staffMember: { role: 'ADMINISTRATOR', deletedAt: null },
    },
    select: { id: true },
  });

const firstName = (name: string) => name.split(' ')[0];

// The last day before today, within the lookback, whose `salaries_due` was
// recorded; the start of the lookback when none was.
const lastAnnouncedDay = async (
  prisma: PrismaClient,
  from: Date,
  today: Date,
): Promise<Date> => {
  const days: Date[] = [];
  for (let day = from; day < today; day = addCivilDays(day, 1)) days.push(day);
  const told = await prisma.notification.findMany({
    where: {
      type: 'salaries_due',
      businessEventKey: {
        in: days.map((day) => `salaries-due:${civilText(day)}`),
      },
    },
    select: { businessEventKey: true },
  });
  const toldKeys = new Set(told.map((notice) => notice.businessEventKey));
  return (
    days
      .filter((day) => toldKeys.has(`salaries-due:${civilText(day)}`))
      .at(-1) ?? from
  );
};

// «Mónica, Daniela y Gabriela ya se pueden pagar», at most three names.
const payableText = (names: string[]): string => {
  if (names.length === 1) return `${names[0]} ya se puede pagar`;
  const shown =
    names.length > 3
      ? [...names.slice(0, 2), `${names.length - 2} más`]
      : names;
  return `${shown.slice(0, -1).join(', ')} y ${shown.at(-1)} ya se pueden pagar`;
};

// The statements among these that an Administrator has the notice of.
const toldStatements = async (
  prisma: PrismaClient,
  prefix: 'salary-held' | 'salary-released',
  ids: string[],
): Promise<Set<string>> => {
  const told = await prisma.notification.findMany({
    where: { businessEventKey: { in: ids.map((id) => `${prefix}:${id}`) } },
    select: { businessEventKey: true },
  });
  return new Set(
    told.map(({ businessEventKey }) =>
      businessEventKey.slice(prefix.length + 1),
    ),
  );
};

// «quincena», «semana», «mes», «día» or «período»: what her held period is.
const periodNouns: Record<PayPeriodShape, string> = {
  day: 'día',
  week: 'semana',
  half: 'quincena',
  month: 'mes',
  short: 'período',
};

const plural = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;

// «falta 1 asistencia», or «1 clase en revisión» when only review holds it.
const heldText = (pending: number, inReview: number): string =>
  pending > 0
    ? pending === 1
      ? 'falta 1 asistencia'
      : `faltan ${pending} asistencias`
    : `${plural(inReview, 'clase', 'clases')} en revisión`;

// «vie 15 ene · 19:00 · Centro · Reformer · Falta tomar asistencia».
const missingClass = (detail: string) => {
  const [day, , , classType] = detail.split(' · ');
  return { day, classType };
};

// Owner, 2026-11-28 (staff payments) and AFT-027 (follow-ups 339 and 339b),
// each at 09:00 in Bolivia and once per business event (ADR-0024):
// `salaries_due`: the Administrator hears what became payable since the last notice,
// «Sueldos por pagar · Bs …», a Trainer's held by a missing Attendance left
// out. `salary_ready`: the Coordinator's statement, which waited a week past
// her month, can now be paid. `salary_attendance_missing`: a Trainer whose
// period opened today hears which class still needs its Attendance.
export const createSalaryReminders = (
  prisma: PrismaClient,
  dependencies: { now: () => Date; record: NotificationRecorder },
) => ({
  execute: async () => {
    const instant = dependencies.now();
    const occurredAt = dateTriggeredPushInstant(instant);
    if (occurredAt === null) return { due: 0, ready: 0, held: 0 };
    const today = boliviaDate(instant);
    const rows = await prisma.payStatement.findMany({
      where: {
        state: 'DRAFT',
        deletedAt: null,
        periodStart: { gte: addCivilDays(today, -400), lte: today },
      },
      orderBy: [{ periodStart: 'asc' }, { createdAt: 'asc' }],
      select: {
        id: true,
        staffMemberId: true,
        periodStart: true,
        periodEnd: true,
        evaluationId: true,
        totalCentavos: true,
        staffMember: { select: { name: true, role: true } },
        lines: {
          where: { deletedAt: null },
          orderBy: { position: 'asc' },
          select: { kind: true, detail: true },
        },
      },
    });
    const drafts = rows.map((row) => ({
      ...row,
      role: paidRoleOf(row),
      approvableOn: approvableOn(row),
      // What holds it: a class without its Attendance, or in review.
      lines: row.lines.filter(({ kind }) => holds.includes(kind)),
    }));
    const administrators = await administratorAccounts(prisma);
    let due = 0;
    let ready = 0;
    let held = 0;

    // Independent review (AFT-027): what became payable since the last
    // notice, so a day the worker missed is told the next one. A period
    // counts from the day it can be paid; an Evaluation, held during its own
    // day, from the next morning, so it is never told twice.
    const lookbackFrom = addCivilDays(today, -readyLookbackDays);
    const since = await lastAnnouncedDay(prisma, lookbackFrom, today);
    const opensOn = (draft: (typeof drafts)[number]) =>
      draft.approvableOn.getTime();
    // Told as held, and nothing holds it any more: it has its own notice, since
    // its day may have been announced without it (V03-11).
    const free = drafts.filter(
      (draft) => draft.lines.length === 0 && draft.role === 'TRAINER',
    );
    const freeIds = free.map(({ id }) => id);
    const wasHeld = await toldStatements(prisma, 'salary-held', freeIds);
    const wasReleased = await toldStatements(
      prisma,
      'salary-released',
      freeIds,
    );
    for (const draft of free) {
      if (!wasHeld.has(draft.id) || wasReleased.has(draft.id)) continue;
      await prisma.$transaction(async (transaction) => {
        for (const account of administrators) {
          await dependencies.record(transaction, {
            accountId: account.id,
            category: 'reminder',
            type: 'salaries_due',
            businessEventKey: `salary-released:${draft.id}`,
            title: `Sueldos por pagar · ${bolivianosText(draft.totalCentavos)}`,
            message: payableText([firstName(draft.staffMember.name)]),
            destination: { type: 'staff_pay', id: null },
            occurredAt,
          });
          due += 1;
        }
      });
    }
    const payable = drafts.filter((draft) => {
      if (
        draft.lines.length > 0 ||
        draft.role === 'COORDINATOR' ||
        wasHeld.has(draft.id)
      ) {
        return false;
      }
      return draft.evaluationId === null
        ? opensOn(draft) > since.getTime() && opensOn(draft) <= today.getTime()
        : opensOn(draft) >= since.getTime() && opensOn(draft) < today.getTime();
    });
    if (payable.length > 0) {
      const total = payable.reduce(
        (sum, draft) => sum + draft.totalCentavos,
        0,
      );
      const names = [
        ...new Set(payable.map((draft) => firstName(draft.staffMember.name))),
      ];
      await prisma.$transaction(async (transaction) => {
        for (const account of administrators) {
          await dependencies.record(transaction, {
            accountId: account.id,
            category: 'reminder',
            type: 'salaries_due',
            businessEventKey: `salaries-due:${civilText(today)}`,
            title: `Sueldos por pagar · ${bolivianosText(total)}`,
            message: payableText(names),
            destination: { type: 'staff_pay', id: null },
            occurredAt,
          });
          due += 1;
        }
      });
    }

    // A period that opened in the lookback held by a missing Attendance or a
    // class in review: told once each (its key), the day it is first seen.
    const heldByAttendance = drafts.filter(
      (draft) =>
        draft.role === 'TRAINER' &&
        draft.lines.length > 0 &&
        opensOn(draft) >= lookbackFrom.getTime() &&
        opensOn(draft) <= today.getTime(),
    );
    for (const draft of heldByAttendance) {
      const period = { from: draft.periodStart, until: draft.periodEnd };
      const pending = draft.lines.filter(
        (line) => line.kind === lineKinds.attendance_pending,
      );
      const inReview = draft.lines.length - pending.length;
      // 339b (E-F07p): «Andrea Suárez · 1–15 dic», «Sueldo sin revisar ·
      // falta 1 asistencia».
      await prisma.$transaction(async (transaction) => {
        for (const account of administrators) {
          await dependencies.record(transaction, {
            accountId: account.id,
            category: 'reminder',
            type: 'salary_held',
            businessEventKey: `salary-held:${draft.id}`,
            title: `${draft.staffMember.name} · ${payPeriodLabel(period)}`,
            message: `Sueldo sin revisar · ${heldText(pending.length, inReview)}`,
            // It opens Sueldos, where it waits in «Más adelante».
            destination: { type: 'staff_pay', id: null },
            occurredAt,
          });
        }
      });
      const trainer = await prisma.account.findFirst({
        where: {
          staffMemberId: draft.staffMemberId,
          deletedAt: null,
          disabledAt: null,
        },
        select: { id: true },
      });
      held += 1;
      // A class in review waits on the Administrator, not on her.
      const [firstPending] = pending;
      if (trainer === null || firstPending === undefined) continue;
      const first = missingClass(firstPending.detail);
      const one = pending.length === 1;
      await prisma.$transaction((transaction) =>
        dependencies.record(transaction, {
          accountId: trainer.id,
          category: 'reminder',
          type: 'salary_attendance_missing',
          businessEventKey: `salary-attendance-missing:${draft.id}`,
          title: one
            ? `Falta la asistencia de ${first.classType} (${first.day})`
            : `Faltan ${pending.length} asistencias de tus clases`,
          message: `${one ? 'Guárdala' : 'Guárdalas'} para revisar tu ${periodNouns[payPeriodShape(period)]}.`,
          destination: { type: 'own_pay', id: null },
          occurredAt,
        }),
      );
    }

    const opened = drafts.filter((draft) => {
      const opens = draft.approvableOn;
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
            title: `Ya puedes pagarle a ${firstName(draft.staffMember.name)}`,
            message: `Su sueldo de ${monthName(draft.periodStart)} está listo: ${bolivianosText(draft.totalCentavos)}.`,
            destination: { type: 'staff_pay_statement', id: draft.id },
            occurredAt,
          });
          ready += 1;
        }
      });
    }
    return { due, ready, held };
  },
});
