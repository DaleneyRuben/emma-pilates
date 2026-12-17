import type { PrismaClient } from '../../generated/prisma/client';
import { dateTriggeredPushInstant } from '../../notifications/date-triggered-push';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import { addCivilDays, boliviaDate } from '../../time/bolivia-time';
import { bolivianosText } from './pay-line-detail';
import { civilText, isWholeMonth } from './pay-period';
import { monthName, payPeriodLabel } from './pay-period-label';
import { approvableOn, lineKinds } from './pay-statement-rows';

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

const firstName = (name: string) => name.split(' ')[0];

// «Mónica, Daniela y Gabriela ya se pueden pagar», at most three names.
const payableText = (names: string[]): string => {
  if (names.length === 1) return `${names[0]} ya se puede pagar`;
  const shown =
    names.length > 3
      ? [...names.slice(0, 2), `${names.length - 2} más`]
      : names;
  return `${shown.slice(0, -1).join(', ')} y ${shown.at(-1)} ya se pueden pagar`;
};

// «quincena», «semana», «mes» or «día»: what her held period is.
const periodNoun = (period: { from: Date; until: Date }): string => {
  const days = Math.round(
    (period.until.getTime() - period.from.getTime()) / 86_400_000,
  );
  if (isWholeMonth(period)) return 'mes';
  if (days === 1) return 'día';
  if (days === 7 && period.from.getUTCDay() === 1) return 'semana';
  return 'quincena';
};

// «vie 15 ene · 19:00 · Centro · Reformer · Falta tomar asistencia».
const missingClass = (detail: string) => {
  const [day, , , classType] = detail.split(' · ');
  return { day, classType };
};

// Owner, 2026-11-28 (staff payments) and AFT-027 (follow-ups 339 and 339b),
// each at 09:00 in Bolivia and once per business event (ADR-0024):
// `salaries_due`: the Administrator hears what became payable today,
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
    const drafts = await prisma.payStatement.findMany({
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
          where: { deletedAt: null, kind: lineKinds.attendance_pending },
          orderBy: { position: 'asc' },
          select: { detail: true },
        },
      },
    });
    const administrators = await administratorAccounts(prisma);
    let due = 0;
    let ready = 0;
    let held = 0;

    const openedToday = drafts.filter(
      (draft) => approvableOn(draft).getTime() === today.getTime(),
    );
    const payable = openedToday.filter(
      (draft) =>
        draft.lines.length === 0 && draft.staffMember.role !== 'COORDINATOR',
    );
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

    const heldByAttendance = openedToday.filter(
      (draft) => draft.staffMember.role === 'TRAINER' && draft.lines.length > 0,
    );
    for (const draft of heldByAttendance) {
      const period = { from: draft.periodStart, until: draft.periodEnd };
      const missing = draft.lines.length;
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
            message: `Sueldo sin revisar · ${missing === 1 ? 'falta 1 asistencia' : `faltan ${missing} asistencias`}`,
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
      if (trainer === null) continue;
      const first = missingClass(draft.lines[0].detail);
      const one = draft.lines.length === 1;
      await prisma.$transaction((transaction) =>
        dependencies.record(transaction, {
          accountId: trainer.id,
          category: 'reminder',
          type: 'salary_attendance_missing',
          businessEventKey: `salary-attendance-missing:${draft.id}`,
          title: one
            ? `Falta la asistencia de ${first.classType} (${first.day})`
            : `Faltan ${draft.lines.length} asistencias de tus clases`,
          message: `${one ? 'Guárdala' : 'Guárdalas'} para revisar tu ${periodNoun(period)}.`,
          destination: { type: 'own_pay', id: null },
          occurredAt,
        }),
      );
      held += 1;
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
