import { FreezesScreen } from "../administrator/freezes-screen";
import { AdministratorHomeScreen } from "../administrator/home/administrator-home-screen";
import { PendingPaymentsScreen } from "../administrator/pending-payments-screen";
import { ReviewFreezeScreen } from "../administrator/review-freeze-screen";
import { ReviewPaymentScreen } from "../administrator/review-payment-screen";
import { PaySalaryScreen } from "../administrator/salaries/pay-salary-screen";
import { SalariesScreen } from "../administrator/salaries/salaries-screen";
import { SalaryLinesScreen } from "../administrator/salaries/salary-lines-screen";
import { SalaryPayoutQrScreen } from "../administrator/salaries/salary-payout-qr-screen";
import { CashCloseScreen } from "../cash-close/cash-close-screen";
import { ContactListScreen } from "../coordinator/contact-list-screen";
import { EquipmentFaultScreen } from "../equipment-faults/equipment-fault-screen";
import { EquipmentFaultsScreen } from "../equipment-faults/equipment-faults-screen";
import { InvoiceScreen } from "../invoices/invoice-screen";
import { InvoicesScreen } from "../invoices/invoices-screen";
import { StaffNotificationsScreen } from "../profile/staff-notifications-screen";

import { healthPauseScreens } from "./health-pause-screens";

/**
 * The Administrator's Pagos stack. E-D01 (owner, 2026-11-28, «Mosaico»): its
 * root is her home («Inicio» since redesign round 2), and everything waiting for her opens from it;
 * «Cancelar una clase» opens from Horario only.
 */
export const administratorPaymentsScreens = {
  Payments: AdministratorHomeScreen,
  PendingPayments: PendingPaymentsScreen,
  ReviewPayment: ReviewPaymentScreen,
  Freezes: FreezesScreen,
  ReviewFreeze: ReviewFreezeScreen,
  ...healthPauseScreens,
  // Owner, 2026-11-28 (placement A): the equipment faults.
  EquipmentFaults: EquipmentFaultsScreen,
  EquipmentFault: EquipmentFaultScreen,
  // E-D31: Sueldos del personal.
  Salaries: SalariesScreen,
  PaySalary: PaySalaryScreen,
  SalaryLines: SalaryLinesScreen,
  SalaryPayoutQr: SalaryPayoutQrScreen,
  CashClose: CashCloseScreen,
  // EQ-inicio-admin: «Para contactar», with the unfinished purchases.
  ContactList: ContactListScreen,
  Notifications: StaffNotificationsScreen,
  Invoices: InvoicesScreen,
  Invoice: InvoiceScreen,
};
