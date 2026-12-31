// ADR-0070: sound and lock-screen text are separate, explicit choices per
// notification type. `entry` shows the inbox entry's own title and message;
// types whose message names an Evaluation, a Client, a rejection reason, or an
// amount use generic copy instead (ADR-0025). `entry_first_sentence` keeps the
// message short there. The inbox keeps the full text.
export type PushPresentation = {
  sound: boolean;
  lockScreen:
    'entry' | 'entry_first_sentence' | { title: string; body: string };
};

const scheduleChanged = {
  title: 'Cambio en tu agenda',
  body: 'El estudio hizo un cambio en tu agenda. Abre la app para ver el detalle.',
};
const receiptRejected = {
  title: 'Comprobante rechazado',
  body: 'Revisa tu pago en la app.',
};

const catalog: Record<string, PushPresentation> = {
  waitlist_promoted: { sound: true, lockScreen: 'entry' },
  session_cancelled: { sound: true, lockScreen: 'entry' },
  // «Cerrar días» (owner, 2026-12-23): one for each Client, Trainer
  // and Nutritionist. Theirs says a count, never a Client or a time.
  studio_closed: { sound: true, lockScreen: 'entry' },
  session_rescheduled_by_studio: { sound: true, lockScreen: 'entry' },
  // V02-12 (owner, 2026-12-30): what the studio booked or cancelled for her.
  booking_made_by_studio: { sound: true, lockScreen: 'entry' },
  booking_cancelled_by_studio: { sound: true, lockScreen: 'entry' },
  session_assigned: { sound: true, lockScreen: 'entry' },
  evaluation_reminder_day: {
    sound: true,
    lockScreen: {
      title: 'Recordatorio',
      body: 'Tienes una cita próxima. Abre la app para ver el detalle.',
    },
  },
  evaluation_reminder_hour: {
    sound: true,
    lockScreen: {
      title: 'Recordatorio',
      body: 'Tienes una cita próxima. Abre la app para ver el detalle.',
    },
  },
  // 11C (owner, 2026-12-24): the class, its time and until when she can
  // cancel, never her name. An Evaluation's reminder stays private.
  class_reminder_day: { sound: true, lockScreen: 'entry' },
  class_reminder_hour: { sound: true, lockScreen: 'entry' },
  // Owner, 2026-12-23: her unfinished purchase, before it expires. Money stays
  // off the lock screen (ADR-0025).
  purchase_unfinished: {
    sound: true,
    lockScreen: {
      title: 'Te falta un paso',
      body: 'Abre la app para verlo.',
    },
  },
  evaluation_cancelled_by_studio: { sound: true, lockScreen: scheduleChanged },
  // Owner, 2026-12-24: one names the Client and the other her Evaluation.
  evaluation_rescheduled: { sound: false, lockScreen: scheduleChanged },
  // ADR-0119 (owner, 2026-12-26): she has to choose another time.
  evaluation_reschedule_required: { sound: true, lockScreen: scheduleChanged },
  payment_submitted: { sound: true, lockScreen: 'entry' },
  // V07-04 (owner, 2026-12-31): only the hour, never whose nor for what.
  payment_expiring: { sound: true, lockScreen: 'entry' },
  evaluation_payment_expired: {
    sound: true,
    lockScreen: {
      title: 'Tu cita se canceló',
      body: 'Abre la app para ver el detalle.',
    },
  },
  freeze_requested: { sound: true, lockScreen: 'entry' },
  // Owner, 2026-11-28: a new equipment fault, heard as a freeze request is.
  equipment_issue_reported: { sound: true, lockScreen: 'entry' },
  // Staff usability 1.1 (owner, 2026-12-05): the Trainer's «Falta tomar
  // asistencia» names only the class and its time.
  attendance_reminder: { sound: true, lockScreen: 'entry' },
  attendance_review: { sound: false, lockScreen: 'entry' },
  day_off_requested: { sound: false, lockScreen: 'entry' },
  // The message names the Client and the seller's reason (ADR-0025).
  sale_mistake_reported: {
    sound: false,
    lockScreen: {
      title: 'Venta con error',
      body: 'Avisaron un error en una venta. Abre la app para verlo.',
    },
  },
  day_off_approved: { sound: false, lockScreen: 'entry' },
  // The message carries the rejection reason (ADR-0025).
  day_off_rejected: {
    sound: false,
    lockScreen: {
      title: 'Días libres',
      body: 'Hay una respuesta a tu pedido. Abre la app para verla.',
    },
  },
  // Booking ADR-0017: her plan's pause, said without its reason.
  plan_paused: { sound: true, lockScreen: 'entry' },
  plan_pause_changed: { sound: true, lockScreen: 'entry' },
  plan_pause_ended: { sound: true, lockScreen: 'entry' },
  founder_membership_lost: { sound: false, lockScreen: 'entry' },
  founder_membership_recovered: { sound: false, lockScreen: 'entry' },
  // The message names the Client (ADR-0025).
  client_plan_pause: {
    sound: false,
    lockScreen: {
      title: 'Pausa de un plan',
      body: 'Abre la app para verla.',
    },
  },
  // What it cancelled is said in the inbox alone (owner, 2026-12-22).
  freeze_approved: { sound: true, lockScreen: 'entry_first_sentence' },
  freeze_refused: {
    sound: true,
    lockScreen: {
      title: 'Pausa de tu plan',
      body: 'Revisa tu plan en la app.',
    },
  },
  payment_rejected: { sound: true, lockScreen: receiptRejected },
  // Its message carries the rejection reason too. She sends another receipt
  // (ADR-0119), as with the notice below.
  payment_regularization_rejected: {
    sound: true,
    lockScreen: receiptRejected,
  },
  payment_observed: {
    sound: true,
    lockScreen: { title: 'Revisa tu pago', body: 'Revisa tu pago en la app.' },
  },
  // Owner, 2026-12-24: a plan's name, never an amount.
  payment_regularized: { sound: false, lockScreen: 'entry' },
  purchase_voided: { sound: false, lockScreen: 'entry' },
  evaluation_booked: {
    sound: false,
    lockScreen: {
      title: 'Nueva cita',
      body: 'Tienes una nueva cita en tu agenda.',
    },
  },
  evaluation_cancelled: {
    sound: false,
    lockScreen: {
      title: 'Cita cancelada',
      body: 'Se canceló una cita de tu agenda.',
    },
  },
  // Owner, 2026-12-25: she waits for it to know her plan is ready (ADR-0118).
  payment_confirmed: { sound: true, lockScreen: 'entry' },
  // FIX-044: names the purchase, never an amount.
  invoice_ready: { sound: false, lockScreen: 'entry' },
  // Idea 17 (owner, 2026-12-23): it never says who bought a Plan.
  guest_pass_reward: { sound: false, lockScreen: 'entry' },
  // Idea 5 (owner, 2026-12-23): it names neither the class nor its time.
  lifecycle_day_2: { sound: false, lockScreen: 'entry' },
  // Idea 16 (owner, 2026-12-23): the approved lock screen shows it whole.
  google_review: { sound: false, lockScreen: 'entry' },
  // Idea 9 (owner, 2026-12-23): a date and a discount, never an amount.
  founder_discount_ending: { sound: false, lockScreen: 'entry' },
  subscription_expiring: { sound: false, lockScreen: 'entry' },
  // Idea 13 (owner, 2026-12-23): the approved lock screen shows it whole.
  classes_ran_out: { sound: false, lockScreen: 'entry' },
  // Owner, 2026-11-28: the Administrator's reason, never an account or an amount.
  payout_qr_problem: { sound: false, lockScreen: 'entry' },
  // Owner, 2026-11-28 (staff payments): the month and how many, never an
  // amount; the two with an amount keep it off the lock screen (ADR-0025).
  // AFT-027 (follow-up 339b): its title now says the total to pay.
  salaries_due: {
    sound: false,
    lockScreen: {
      title: 'Sueldos por pagar',
      body: 'Míralos en Sueldos del personal.',
    },
  },
  // AFT-027: a Trainer's period held by a class without its Attendance.
  salary_attendance_missing: { sound: false, lockScreen: 'entry' },
  // 339b (E-F07p): the Administrator's «Andrea Suárez · 1–15 dic».
  salary_held: {
    sound: false,
    lockScreen: {
      title: 'Un sueldo sin revisar',
      body: 'Míralo en Sueldos del personal.',
    },
  },
  salary_ready: {
    sound: false,
    lockScreen: {
      title: 'Un sueldo listo para pagar',
      body: 'Míralo en Sueldos del personal.',
    },
  },
  salary_paid: {
    sound: false,
    lockScreen: {
      title: 'Te pagamos tu sueldo',
      body: 'Mira el detalle en Mis pagos.',
    },
  },
  // Follow-up 338b: she asked for this one, and its text names nobody.
  presale_started: { sound: true, lockScreen: 'entry' },
  // Booking ADR-0022: an Administrator said that booking is open.
  booking_opened: { sound: true, lockScreen: 'entry' },
  // REL-012: names only the type and the app, never the text or the sender.
  feedback_received: { sound: false, lockScreen: 'entry' },
};

// A type added without a catalog entry stays silent and private until its
// journey justifies more.
const uncatalogued: PushPresentation = {
  sound: false,
  lockScreen: {
    title: 'Emma Pilates',
    body: 'Tienes una notificación nueva.',
  },
};

export const presentNotification = (type: string): PushPresentation =>
  Object.hasOwn(catalog, type) ? catalog[type] : uncatalogued;
