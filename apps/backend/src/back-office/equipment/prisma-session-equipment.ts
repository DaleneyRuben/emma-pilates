import type { Prisma, PrismaClient } from '../../generated/prisma/client';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { BackOfficeError } from '../back-office-errors';
import {
  requireBranchReporter,
  requireLeadingTrainer,
} from './equipment-access';
import { equipmentKindOfClassType, type EquipmentKind } from './equipment-kind';
import {
  equipmentSelect,
  recordIssue,
  sortEquipment,
  toEquipmentView,
  translateEquipmentError,
  type EquipmentView,
  type IssueReport,
} from './equipment-records';
import { reportOnce } from './report-once';
import { recordStockDamage } from './equipment-stock-records';
import { requireActiveBranch } from '../booking-references';
import type { BackOfficeActor } from '../back-office-errors';
import {
  equipmentTypeOfClassType,
  type EquipmentTypeView,
} from './equipment-types';
import { listBranchStocks } from './prisma-equipment-stocks';
import { listActiveTypes } from './prisma-equipment-types';
import { notifyEquipmentIssueReported } from './equipment-issue-notice';
import {
  recordNotification as defaultNotificationRecorder,
  type NotificationRecorder,
} from '../../notifications/prisma-notification-store';

type Database = Prisma.TransactionClient | PrismaClient;

export type SessionEquipmentType = Omit<EquipmentTypeView, 'legacyKind'> & {
  units: EquipmentView[];
  usable: number;
  quantity: number;
};

export type SessionIssueReport =
  | (IssueReport & { equipmentId: string })
  | { typeId: string; quantity: number; description: string };

// Back Office reads the Session it reports from but never writes it (ADR-0011).
const findLedSession = async (
  database: Database,
  sessionId: string,
  principal: AuthenticatedPrincipal,
) => {
  const session = await database.session.findUnique({
    where: { id: sessionId },
    select: {
      id: true,
      branchId: true,
      trainerStaffMemberId: true,
      classType: { select: { name: true } },
    },
  });
  const actor = requireLeadingTrainer(principal, session);
  return { actor, session: session! };
};

const firstWhere = <Item>(items: Item[], first: (item: Item) => boolean) => [
  ...items.filter(first),
  ...items.filter((item) => !first(item)),
];

// The Branch's Equipment; a Session's own kind (and type) comes first.
const listAt = async (
  database: PrismaClient,
  branchId: string,
  className: string | null,
) => {
  const [types, rows, stocks] = await Promise.all([
    listActiveTypes(database),
    database.equipment.findMany({
      where: { branchId, archivedAt: null },
      select: equipmentSelect,
    }),
    listBranchStocks(database, branchId),
  ]);
  const units = sortEquipment(rows).map(toEquipmentView);
  const kind = className === null ? null : equipmentKindOfClassType(className);
  const type =
    className === null ? undefined : equipmentTypeOfClassType(className, types);
  const seeded = units.filter(
    (unit): unit is EquipmentView & { kind: EquipmentKind } =>
      unit.kind !== null,
  );
  return {
    kind,
    typeId: type?.id ?? null,
    items: firstWhere(seeded, (item) => item.kind === kind),
    types: firstWhere(types, (item) => item.id === type?.id).map(
      (item): SessionEquipmentType => {
        const stock = stocks.find((entry) => entry.typeId === item.id);
        return {
          id: item.id,
          name: item.name,
          tracking: item.tracking,
          units: units.filter((unit) => unit.typeId === item.id),
          usable: stock?.usable ?? 0,
          quantity: stock?.quantity ?? 0,
        };
      },
    ),
  };
};

// Records a fault on a unit or a count of damaged ones at the Branch, and
// tells the managers (E-H06).
const reportAt = async (
  transaction: Prisma.TransactionClient,
  branchId: string,
  input: SessionIssueReport,
  actor: BackOfficeActor,
  context: { now: Date; record: NotificationRecorder },
) => {
  const notify = async <Issue extends { id: string }>(issue: Issue) => {
    await notifyEquipmentIssueReported(transaction, issue.id, context.record);
    return issue;
  };
  if ('typeId' in input) {
    const { typeId, quantity, description } = input;
    return notify(
      await recordStockDamage(
        transaction,
        { typeId, quantity, description, branchId },
        actor,
        context.now,
      ),
    );
  }
  const equipment = await transaction.equipment.findUnique({
    where: { id: input.equipmentId },
    select: { id: true, branchId: true, archivedAt: true },
  });
  if (equipment === null || equipment.branchId !== branchId) {
    throw new BackOfficeError('equipment_not_found');
  }
  return notify(
    await recordIssue(transaction, equipment, input, actor, context.now),
  );
};

// BKO-004: a Trainer reports a fault from a Session of her agenda, choosing
// among the Equipment of that Session's Branch. FIX-067: `items` keeps only
// the seeded types' units for old Staff app builds; `types` has every type.
export const createPrismaSessionEquipment = (
  prisma: PrismaClient,
  dependencies: { now: () => Date; record?: NotificationRecorder },
) => ({
  // The Session's own kind (and type) comes first; the rest keep type order.
  listSessionEquipment: async (
    input: { sessionId: string },
    principal: AuthenticatedPrincipal,
  ) => {
    const { session } = await findLedSession(
      prisma,
      input.sessionId,
      principal,
    );
    const listed = await listAt(
      prisma,
      session.branchId,
      session.classType.name,
    );
    return { sessionId: session.id, ...listed };
  },

  reportSessionIssue: async (
    input: SessionIssueReport & { sessionId: string },
    principal: AuthenticatedPrincipal,
    key?: string,
  ) =>
    reportOnce(
      prisma,
      {
        principal,
        command: 'report_session_equipment_issue',
        key,
        input,
        now: dependencies.now,
      },
      async (transaction) => {
        const { actor, session } = await findLedSession(
          transaction,
          input.sessionId,
          principal,
        );
        return reportAt(transaction, session.branchId, input, actor, {
          now: dependencies.now(),
          record: dependencies.record ?? defaultNotificationRecorder,
        });
      },
    ).catch(translateEquipmentError),

  // Staff usability 1.3 and 3.9: from her Perfil, without a Session.
  listBranchEquipment: async (
    input: { branchId: string },
    principal: AuthenticatedPrincipal,
  ) => {
    requireBranchReporter(principal, input.branchId);
    await requireActiveBranch(prisma, input.branchId);
    const listed = await listAt(prisma, input.branchId, null);
    return { branchId: input.branchId, types: listed.types };
  },

  reportBranchIssue: async (
    input: SessionIssueReport & { branchId: string },
    principal: AuthenticatedPrincipal,
    key?: string,
  ) => {
    const actor = requireBranchReporter(principal, input.branchId);
    return reportOnce(
      prisma,
      {
        principal,
        command: 'report_branch_equipment_issue',
        key,
        input,
        now: dependencies.now,
      },
      async (transaction) => {
        await requireActiveBranch(transaction, input.branchId);
        return reportAt(transaction, input.branchId, input, actor, {
          now: dependencies.now(),
          record: dependencies.record ?? defaultNotificationRecorder,
        });
      },
    ).catch(translateEquipmentError);
  },
});

export type SessionEquipment = ReturnType<typeof createPrismaSessionEquipment>;
