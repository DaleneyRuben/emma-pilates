import { presentNotification } from './notification-catalog';

const audible = [
  'waitlist_promoted',
  'session_cancelled',
  // «Cerrar días» (owner, 2026-12-23).
  'studio_closed',
  'session_rescheduled_by_studio',
  'booking_made_by_studio',
  'booking_cancelled_by_studio',
  'session_assigned',
  'evaluation_reminder_day',
  'evaluation_reminder_hour',
  'class_reminder_day',
  'class_reminder_hour',
  // Owner, 2026-12-23: «Te falta un paso», before her purchase expires.
  'purchase_unfinished',
  'evaluation_cancelled_by_studio',
  'payment_submitted',
  'payment_rejected',
  'freeze_requested',
  'freeze_approved',
  'freeze_refused',
  // Owner, 2026-11-28: a new equipment fault, as a freeze request.
  'equipment_issue_reported',
  // Staff usability 1.1 (owner, 2026-12-05): «Falta tomar asistencia».
  'attendance_reminder',
  // Follow-up 338b: the preventa push says its own approved text.
  'presale_started',
  // Booking ADR-0022: she was told she would hear of it.
  'booking_opened',
  // Owner, 2026-12-25: she waits for it to know she has her plan.
  'payment_confirmed',
  // ADR-0119 (owner, 2026-12-26): each asks her to do something.
  'payment_observed',
  'payment_regularization_rejected',
  'evaluation_reschedule_required',
];
const silent = [
  'evaluation_booked',
  'evaluation_cancelled',
  'subscription_expiring',
  'classes_ran_out',
  // Idea 9 (owner, 2026-12-23): «Guarda tu 15 % de descuento».
  'founder_discount_ending',
  // Owner, 2026-11-28: the payout QR's only notice now.
  'payout_qr_problem',
  // Owner, 2026-11-28 (staff payments): quiet, as the other money notices.
  'salaries_due',
  'salary_ready',
  'salary_paid',
  'salary_attendance_missing',
  'salary_held',
];
// Their inbox text names an Evaluation, a Client, a rejection reason, or an
// amount, so the lock screen shows generic copy instead (ADR-0025).
const privateTypes = [
  'evaluation_reminder_day',
  'evaluation_reminder_hour',
  // Owner, 2026-12-23: «Te falta un paso», before her purchase expires.
  'purchase_unfinished',
  'evaluation_cancelled_by_studio',
  'evaluation_booked',
  'evaluation_cancelled',
  'payment_rejected',
  'freeze_refused',
  'payment_observed',
  'payment_regularization_rejected',
  'evaluation_reschedule_required',
  // A salary's amount stays off the lock screen, and a held one's name.
  'salaries_due',
  'salary_held',
  'salary_ready',
  'salary_paid',
];

describe('notification catalog (ADR-0070)', () => {
  it.each(audible)('plays the standard sound for %s', (type) => {
    expect(presentNotification(type).sound).toBe(true);
  });

  it.each(silent)('delivers %s silently', (type) => {
    expect(presentNotification(type).sound).toBe(false);
  });

  it.each(privateTypes)('keeps %s off the lock screen', (type) => {
    const { lockScreen } = presentNotification(type);

    expect(lockScreen).not.toBe('entry');
  });

  it.each(
    [...audible, ...silent].filter(
      (type) => !privateTypes.includes(type) && type !== 'freeze_approved',
    ),
  )('shows the inbox text of %s', (type) => {
    expect(presentNotification(type).lockScreen).toBe('entry');
  });

  it('shows the first sentence of an approved Freeze', () => {
    expect(presentNotification('freeze_approved').lockScreen).toBe(
      'entry_first_sentence',
    );
  });

  it('delivers an uncatalogued type silently with generic copy', () => {
    expect(presentNotification('studio_announcement')).toEqual({
      sound: false,
      lockScreen: {
        title: 'Emma Pilates',
        body: 'Tienes una notificación nueva.',
      },
    });
  });

  // 11C (owner, 2026-12-24): a class is said whole; an Evaluation never is.
  it('reads the class reminders whole, and keeps those of an Evaluation private', () => {
    for (const kind of ['day', 'hour']) {
      expect(presentNotification(`class_reminder_${kind}`)).toEqual({
        sound: true,
        lockScreen: 'entry',
      });
      expect(presentNotification(`evaluation_reminder_${kind}`)).toEqual({
        sound: true,
        lockScreen: {
          title: 'Recordatorio',
          body: 'Tienes una cita próxima. Abre la app para ver el detalle.',
        },
      });
    }
  });

  it('names a refused freeze as the pause of her plan', () => {
    expect(presentNotification('freeze_refused').lockScreen).toEqual({
      title: 'Pausa de tu plan',
      body: 'Revisa tu plan en la app.',
    });
  });

  it('never puts names, reasons, or amounts in generic copy', () => {
    for (const type of privateTypes) {
      const { lockScreen } = presentNotification(type);
      if (typeof lockScreen === 'string')
        throw new Error(`${type} shows its entry`);
      expect(`${lockScreen.title} ${lockScreen.body}`).not.toMatch(
        /\d|Bs|evaluaci/i,
      );
    }
  });

  it('reads the question about her first class on the lock screen, without a sound', () => {
    expect(presentNotification('lifecycle_day_2')).toEqual({
      sound: false,
      lockScreen: 'entry',
    });
  });

  it('reads the request for a review on the lock screen, without a sound', () => {
    expect(presentNotification('google_review')).toEqual({
      sound: false,
      lockScreen: 'entry',
    });
  });

  it('reads the class won by an invitation on the lock screen, without a sound', () => {
    expect(presentNotification('guest_pass_reward')).toEqual({
      sound: false,
      lockScreen: 'entry',
    });
  });

  // Audit finding 4-13 (owner, 2026-12-24): they say what they are about.
  it.each([
    ['founder_membership_lost', 'entry'],
    ['purchase_voided', 'entry'],
    ['payment_regularized', 'entry'],
    [
      'evaluation_rescheduled',
      {
        title: 'Cambio en tu agenda',
        body: 'El estudio hizo un cambio en tu agenda. Abre la app para ver el detalle.',
      },
    ],
  ])('says what %s is about, without a sound', (type, lockScreen) => {
    expect(presentNotification(type)).toEqual({ sound: false, lockScreen });
  });

  // ADR-0119 (owner, 2026-12-26): their words stay and they are heard.
  it.each([
    [
      'payment_observed',
      { title: 'Revisa tu pago', body: 'Revisa tu pago en la app.' },
    ],
    [
      'payment_regularization_rejected',
      { title: 'Comprobante rechazado', body: 'Revisa tu pago en la app.' },
    ],
    [
      'evaluation_reschedule_required',
      {
        title: 'Cambio en tu agenda',
        body: 'El estudio hizo un cambio en tu agenda. Abre la app para ver el detalle.',
      },
    ],
  ])('says what %s is about, with a sound', (type, lockScreen) => {
    expect(presentNotification(type)).toEqual({ sound: true, lockScreen });
  });
});
