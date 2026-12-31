import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';

const sourceRoot = resolve(process.cwd(), 'src');

// Bounded contexts own their models and commands; they may only reach each
// other through the edges listed here.
const contexts = [
  'back-office',
  'booking',
  'notifications',
  'studio',
  'system-identity',
  'uploads',
];
const allowedContextEdges: Record<string, string[]> = {
  // Back Office reads Branches and Staff Members through its own read-only
  // queries (ADR-0011). It keeps a Salary Payment's receipt photo through the
  // uploads slice and storage port, as Booking does (BKO-008). It reminds a
  // staff member of her payout QR's expiry through the notification recorder
  // (FIX-072), as Booking and feedback do.
  'back-office': ['notifications', 'uploads'],
  // Studio Management reads Booking through its own queries and imports no
  // other context (ADR-0011).
  studio: [],
  // Booking records notifications and streams receipt objects through the
  // uploads storage port.
  booking: ['notifications', 'uploads'],
  notifications: [],
  // Feedback notifies the Administrators through the notification recorder
  // (REL-012).
  'system-identity': ['notifications'],
  uploads: [],
};
// Every context may authenticate callers through the shared authentication
// slice and wire its provider by importing the System Identity Nest module.
const sharedContextSlices = [
  'system-identity/authentication',
  'system-identity/system-identity.module',
  // Registration attributes the referrer inside its own transaction through
  // this Booking-owned slice (PAY-001 decision d).
  'booking/payments/referral-attribution',
  // Registration and the Assistant's invitation record how the new Client
  // found the studio in the same transaction (BKM-011).
  'booking/acquisition/acquisition',
  'booking/acquisition/acquisition-errors',
  'booking/acquisition/record-client-acquisition',
  // A new Client gets her readable Referral Code in the same transaction
  // (BKM-017).
  'booking/acquisition/referral-code-claim',
  // Registration opens the friend's Guest Pass in the same transaction
  // (BKM-014). Verification and invitation activation call the same command
  // through the slice that finds the referrer.
  'booking/payments/open-guest-pass',
  'booking/payments/open-verified-guest-pass',
  // Finanzas asks Booking for the month's Nutritionist cost (ADR-0103).
  'booking/evaluations/nutritionist-cost',
  // A Nutritionist's pay asks Booking for the month's Evaluations she held
  // (owner, 2026-11-28, ADR-0103).
  'booking/evaluations/nutritionist-month-evaluations',
  // A Trainer's open pay statement follows her Attendance at once: Booking
  // redrafts it right after saving one (tester, round 4, 2026-12-10).
  'back-office/payroll/trainer-statement-redraft',
  // «Asistencia por revisar» says what is left of a class whose half was
  // already paid (V03-07, owner, 2026-12-30).
  'back-office/payroll/half-paid-class',
  // The same for a Nutritionist's open statement and an Evaluation's mark
  // (review finding 5, PR #447).
  'back-office/payroll/nutritionist-statement-redraft',
  // One definition of «renovó» for the Coordinator's bonus and the KPIs
  // (owner decision 5, 2026-10-28).
  'booking/payments/plan-renewals',
  // One real-sale rule, with REL-016's store-review seam, for first Plans,
  // renewals, and income.
  'booking/payments/real-plan-sale',
  // One name for what a sale sold, for the Administrator's notice of it
  // (V01-16): an Evaluation's row keeps the Client's Plan as its snapshot.
  'booking/payments/payment-label',
  // One definition of when a paid Evaluation's transfer lapses, for the
  // Administrator's notice of it (V07-04).
  'booking/evaluations/evaluation-hold',
  // One definition of when booking is open (booking ADR-0022): El mes names a
  // Client who has not booked only once she can.
  'booking/studio-settings/booking-opening',
  // The founder price a sale charges, for the break-even in 8-class Plans.
  'booking/payments/founder-membership',
  // Staff management creates, reissues, and disables the Staff Member's
  // Account inside its own transaction through this System Identity slice
  // (IDN-007).
  'system-identity/staff-accounts',
  // Closing a Client's Account revokes its sessions and marks the Account
  // removed inside the Booking & Membership closure transaction (BE-007).
  'system-identity/account-closure',
  // Staff management's email commands carry the staff email budget guard
  // (BE-013).
  'system-identity/staff-email-budget',
];
// Shared kernel folders may depend on each other but never on a context.
const sharedKernel = [
  'backup',
  'config',
  'database',
  'deployment',
  'generated',
  'health',
  'http',
  'jobs',
  'links',
  'monitoring',
  'openapi',
  // The Bolivian mobile rule both contexts store phones by (decision §19.20).
  'phone',
  'time',
];
// Composition roots wire everything together.
// The Run Script runner and its scripts (REL-016) call commands of any
// context, like the development fixtures.
const compositionRoots = [
  'architecture',
  'development-fixtures',
  'script-runner',
];
// Jest manual mocks of node modules the CommonJS unit suite cannot load
// (pg-boss ships only ES modules); they import no context.
const unitTestDoubles = ['__mocks__'];

const listSourceFiles = (directory: string): string[] =>
  readdirSync(directory).flatMap((entry) => {
    const path = join(directory, entry);
    if (statSync(path).isDirectory()) return listSourceFiles(path);
    return path.endsWith('.ts') && !path.endsWith('.spec.ts') ? [path] : [];
  });

const segments = (path: string): string[] =>
  relative(sourceRoot, path).split(sep);

const owner = (path: string): string | null => {
  const parts = segments(path);
  return parts.length > 1 ? parts[0] : null;
};

const relativeImports = (path: string): string[] =>
  [...readFileSync(path, 'utf8').matchAll(/from '(\.[^']*)'/g)].map(
    (match) => match[1],
  );

const violations: string[] = [];

for (const file of listSourceFiles(sourceRoot)) {
  const from = owner(file);
  if (from === null || compositionRoots.includes(from)) continue;

  for (const specifier of relativeImports(file)) {
    const targetPath = resolve(dirname(file), specifier);
    const targetParts = segments(targetPath);
    const target = targetParts[0];
    const targetModule = targetParts.join('/');
    const inSharedSlice = sharedContextSlices.some(
      (slice) => targetModule === slice || targetModule.startsWith(`${slice}/`),
    );
    if (target === from || target === '..') continue;

    // Root-level files are composition roots; only kernel scripts may read them.
    const targetsCompositionRoot = targetParts.length === 1;
    const allowed =
      (targetsCompositionRoot && sharedKernel.includes(from)) ||
      (!targetsCompositionRoot && sharedKernel.includes(target)) ||
      (contexts.includes(from) &&
        (allowedContextEdges[from].includes(target) || inSharedSlice));

    if (!allowed) {
      violations.push(
        `${relative(sourceRoot, file)} -> ${relative(sourceRoot, targetPath)}`,
      );
    }
  }
}

describe('bounded context boundaries', () => {
  it('lists every context and shared kernel folder that exists', () => {
    const folders = readdirSync(sourceRoot).filter((entry) =>
      statSync(join(sourceRoot, entry)).isDirectory(),
    );
    const known = [
      ...contexts,
      ...sharedKernel,
      ...compositionRoots,
      ...unitTestDoubles,
    ];

    expect(folders.filter((folder) => !known.includes(folder))).toEqual([]);
  });

  it('keeps contexts from importing each other outside the allowed edges', () => {
    expect(violations.sort()).toEqual([]);
  });
});
