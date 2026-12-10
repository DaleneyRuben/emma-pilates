# AFT-010: staff usability batch migrations

The owner approved each migration on 2026-12-09, one at a time, in the
backend session of the staff usability batch. All are additive: no column or
table is dropped, nothing is hard-deleted ([ADR-0086](../adr/0086-soft-delete-every-database-row.md)),
and the released 1.5.0 apps keep working.

| # | Migration folder | What it adds | Owner's answer |
| - | ---------------- | ------------ | -------------- |
| 1 | `20261209120000_session_attendance_reminder` | `booking.sessions.attendance_reminder_sent_at`: the worker pushes «Falta tomar asistencia» once, 30 minutes after the end | «Sí, apruebo» |
| 2 | `20261209120100_booking_arrivals` | `booking.booking_arrivals`: the Assistant's «Llegó»; one live row per Booking, «Deshacer» sets `deleted_at` | «Sí, apruebo» |
| 3 | `20261209120200_attendance_reviews` | `back_office.attendance_reviews`: «Asistencia por revisar», answered «Sí vino» / «No vino»; one live per Session; blocks Sueldos approval while open | «Sí, apruebo» |
| 4 | `20261209120300_pay_line_kinds_attendance`, `20261209120400_pay_rules_nobody_attended` | pay line kinds `attendance_pending`, `nobody_attended`, `attendance_in_review`; `pay_rate_rules.nobody_attended_percent` (null on earlier rules, so their pay ignores Attendance; 50 on the new one); a new dated rule from **2026-12-09** with Bs 0 for a Session cancelled for the minimum | «apruebo la migración con inicio desde hoy» (2026-12-09, not 2027-01-01) |
| 5 | `20261209120500_nutritionist_days_off` | `booking.nutritionist_days_off`: «Días libres», states `pending` / `approved` / `rejected` («Pendiente» / «Aprobado»); days with Evaluations wait for an Administrator or the Coordinator | «Sí, apruebo» |
| 6 | `20261209120600_contact_alert_plan_reasons`, `20261209120700_client_contacts` | reasons `plan_ends_within_5_days`, `plan_expired_not_renewed`; `booking.client_contacts`, logged by hand (outcome + optional note), from the alert or the Client file | «Sí, apruebo» |
| 7 | `20261209120800_payment_mistake_reports` | `booking.payment_mistake_reports`: «¿Te equivocaste? Avisar a administración»; one live per Payment; voiding stays on the web | «Sí, apruebo» |

New enum values each sit in a migration of their own, because PostgreSQL
cannot use a value in the transaction that adds it.

Consequence of migration 4's date: once deployed, Sessions from 2026-12-09
until the release are drafted with the new rules (Bs 0 for a Session cancelled
for the minimum, half pay when nobody attended).
