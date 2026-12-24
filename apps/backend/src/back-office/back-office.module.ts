import { Module } from '@nestjs/common';
import { PRISMA_CLIENT } from '../database/database.module';
import { PrismaClient } from '../generated/prisma/client';
import { SystemIdentityModule } from '../system-identity/system-identity.module';
import { boliviaDate } from '../time/bolivia-time';
import {
  backOfficeControllers,
  backOfficeOperations,
  type BackOfficeOperations,
} from './back-office.controller';
import { createPrismaCashCloseExplanations } from './cash-close/prisma-cash-close-explanations';
import { createPrismaCashCloses } from './cash-close/prisma-cash-closes';
import { createPrismaEquipment } from './equipment/prisma-equipment';
import { createPrismaEquipmentStocks } from './equipment/prisma-equipment-stocks';
import { createPrismaEquipmentTypes } from './equipment/prisma-equipment-types';
import { createPrismaSessionEquipment } from './equipment/prisma-session-equipment';
import { createPrismaExpenses } from './expenses/prisma-expenses';
import { createPrismaExpenseMonth } from './expenses/prisma-expense-month';
import { createPrismaVoidExpense } from './expenses/prisma-void-expense';
import { createPrismaFinance } from './finance/prisma-finance';
import { readMonthCosts } from './finance/month-cost-facts';
import { monthFacts } from './finance/month-facts';
import { coordinatorMonthFacts } from './payroll/coordinator-pay-facts';
import { salariedMonthFacts } from './payroll/salaried-pay-facts';
import { createPayoutQrs } from './payout-qr/payout-qrs';
import { createPrismaPayoutQrs } from './payout-qr/prisma-payout-qrs';
import { createPrismaStaffSalaries } from './payroll/prisma-staff-salaries';
import { createStaffSalaries } from './payroll/staff-salaries';
import { createPrismaStaffPayPeriods } from './payroll/prisma-staff-pay-periods';
import { createStaffPayPeriods } from './payroll/staff-pay-periods';
import { createPrismaOwnEarnings } from './payroll/prisma-own-earnings';
import { createPrismaStaffPay } from './payroll/staff-pay';
import { createPrismaPayStatements } from './payroll/prisma-pay-statements';
import { createPrismaSalaryPayments } from './payroll/prisma-salary-payments';
import { createPrismaSalaryReceipts } from './payroll/prisma-salary-receipts';
import { trainerMonthFacts } from './payroll/trainer-pay-facts';
import { createPrismaExpenseReport } from './reports/prisma-expense-report';
import { createPrismaSupplies } from './supplies/prisma-supplies';
import { NOTIFICATION_RECORDER } from '../notifications/notification-recorder.provider';
import { NotificationsModule } from '../notifications/notifications.module';
import type { NotificationRecorder } from '../notifications/prisma-notification-store';

// Inventory, payroll, expenses (BKO-002), equipment (BKO-004), and the daily
// Cash Close (BKO-003).
@Module({
  imports: [SystemIdentityModule, NotificationsModule],
  controllers: backOfficeControllers,
  providers: [
    {
      provide: backOfficeOperations,
      inject: [PRISMA_CLIENT, NOTIFICATION_RECORDER],
      useFactory: (
        prisma: PrismaClient,
        recordNotification: NotificationRecorder,
      ): BackOfficeOperations => {
        const now = () => new Date();
        return {
          supplies: createPrismaSupplies(prisma, { now }),
          salaryPayments: createPrismaSalaryPayments(prisma, {
            now,
            record: recordNotification,
          }),
          salaryReceipts: createPrismaSalaryReceipts(prisma),
          payStatements: createPrismaPayStatements(prisma, {
            now,
            factsOfMonth: (from, until, staffMemberId) =>
              trainerMonthFacts(prisma, from, until, staffMemberId),
            coordinatorFactsOfMonth: (from, until) =>
              coordinatorMonthFacts(prisma, from, until),
            salariedFactsOfMonth: (from, until) =>
              salariedMonthFacts(prisma, from, until, now()),
            record: recordNotification,
          }),
          expenses: {
            ...createPrismaExpenses(prisma, { now }),
            ...createPrismaVoidExpense(prisma, { now }),
            ...createPrismaExpenseMonth(prisma, { now }),
          },
          report: createPrismaExpenseReport(prisma, { now }),
          finance: createPrismaFinance(prisma, {
            ofMonth: (from, until) => monthFacts(prisma, from, until),
            costsOfMonth: (from, until) =>
              readMonthCosts(prisma, { from, until }, boliviaDate(new Date())),
          }),
          equipment: createPrismaEquipment(prisma, {
            now,
            record: recordNotification,
          }),
          equipmentTypes: createPrismaEquipmentTypes(prisma, { now }),
          equipmentStocks: createPrismaEquipmentStocks(prisma, {
            now,
            record: recordNotification,
          }),
          sessionEquipment: createPrismaSessionEquipment(prisma, {
            now,
            record: recordNotification,
          }),
          cashCloses: {
            ...createPrismaCashCloses(prisma, { now }),
            ...createPrismaCashCloseExplanations(prisma, { now }),
          },
          payoutQrs: createPayoutQrs({
            gateway: createPrismaPayoutQrs(prisma, recordNotification),
            now,
          }),
          staffPay: createPrismaStaffPay(prisma, { now }),
          staffSalaries: createStaffSalaries({
            gateway: createPrismaStaffSalaries(prisma),
            now,
          }),
          staffPayPeriods: createStaffPayPeriods({
            gateway: createPrismaStaffPayPeriods(prisma),
            now,
          }),
          ownEarnings: createPrismaOwnEarnings(prisma, { now }),
        };
      },
    },
  ],
})
export class BackOfficeModule {}
