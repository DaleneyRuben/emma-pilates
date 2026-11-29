import { StaffRole, type Prisma } from '../../generated/prisma/client';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';

const damaged = (quantity: number) =>
  `${quantity} ${quantity === 1 ? 'dañado' : 'dañados'}`;

/**
 * Owner, 2026-11-28 (E-H06, placement A): a new fault tells every active
 * Administrator and Coordinator, except the one who reported it; a
 * Coordinator with Branches only hears of hers. The push opens the Branch's
 * «Fallas de equipos».
 */
export const notifyEquipmentIssueReported = async (
  transaction: Prisma.TransactionClient,
  issueId: string,
  record: NotificationRecorder,
): Promise<void> => {
  const issue = await transaction.equipmentIssue.findUniqueOrThrow({
    where: { id: issueId },
    select: {
      description: true,
      quantity: true,
      reportedAt: true,
      reportedByAccountId: true,
      reportedByAccount: {
        select: { staffMember: { select: { name: true } } },
      },
      equipment: {
        select: {
          number: true,
          type: { select: { name: true } },
          branch: { select: { id: true, name: true } },
        },
      },
      stock: {
        select: {
          type: { select: { name: true } },
          branch: { select: { id: true, name: true } },
        },
      },
    },
  });
  const branch = (issue.equipment?.branch ?? issue.stock?.branch)!;
  const reporter = issue.reportedByAccount.staffMember?.name ?? '';
  const what =
    issue.equipment !== null
      ? `${issue.equipment.type.name} ${issue.equipment.number}`
      : `${issue.stock!.type.name} · ${damaged(issue.quantity ?? 1)}`;
  const managers = await transaction.account.findMany({
    where: {
      id: { not: issue.reportedByAccountId },
      activatedAt: { not: null },
      disabledAt: null,
      deletedAt: null,
      staffMember: {
        deletedAt: null,
        OR: [
          { role: StaffRole.ADMINISTRATOR },
          {
            role: StaffRole.COORDINATOR,
            OR: [
              { branchAssignments: { none: { deletedAt: null } } },
              {
                branchAssignments: {
                  some: { deletedAt: null, branchId: branch.id },
                },
              },
            ],
          },
        ],
      },
    },
    select: { id: true },
  });
  for (const manager of managers) {
    await record(transaction, {
      accountId: manager.id,
      category: 'announcement',
      type: 'equipment_issue_reported',
      businessEventKey: `equipment-issue-reported:${issueId}`,
      title: `Nueva falla en ${branch.name}`,
      message: `${what} · ${reporter}: «${issue.description}»`,
      destination: { type: 'equipment_issues', id: branch.id },
      occurredAt: issue.reportedAt,
    });
  }
};
