# Follow-up 339b: short notifications and the «Se paga más adelante» card

Written 2026-12-17, when the owner approved [339](./339-flexible-pay-periods.md) and [339a](./339a-pay-periods-owner-answers.md) with two changes. She did not need to see them again. They are applied on the 339 canvas and in the export.

## The owner's rule for notifications (permanent)

«siempre evitemos mensajes largos en los textos de las notificaciones».

- **Title:** about 40 characters.
- **Body:** at most one short sentence, about 60 characters.
- The details live on the screen the notification opens.
- An in-app row that shows one line (`E-F06`) shows the title, plus the body only if both still fit in about 80 characters.

## Before → after (339/339a)

| Where | Before | After |
| --- | --- | --- |
| Trainer, attendance missing (`E-F06p` and twins; push) | «Falta guardar la asistencia de Reformer del mar 15 dic, 19:00: sin ella tu quincena del 1 al 15 dic no se puede revisar.» | Row: «Falta la asistencia de Reformer (mar 15 dic). Guárdala para revisar tu quincena.» Push: title «Falta la asistencia de Reformer (mar 15 dic)», body «Guárdala para revisar tu quincena.» |
| Trainer, paid (`E-F06p` and twins; push) | «Te pagamos Bs 845 por tu quincena del 16 al 30 nov.» | «Te pagamos Bs 845 por la quincena 16–30 nov.» |
| Daily, weekly, monthly pay (push, `salary-notices.ts`) | «Te pagamos Bs … por tu {período}» | «Te pagamos Bs … por {el día 16 dic / la semana 7–13 dic / noviembre}.» |
| Nutritionist, paid per Evaluation (push) | — (one per Evaluation since 339a) | «Te pagamos Bs 50 por una evaluación.» Body: «Mariana Peña, mié 16 dic.» |
| Coordinator, paid (push) | — | «Te pagamos Bs 3.780 por diciembre.» No body; the breakdown is in «Lo que ganaste por mes». |
| Administrator, salaries due (`E-F07p` and twins; push) | «Sueldos por pagar · Bs 880» / «Mónica, Daniela y Gabriela ya se pueden pagar» | Unchanged: within the rule. |
| Administrator, a period waiting on attendance (`E-F07p`) | «Andrea Suárez · 1–15 dic» / «Sueldo sin revisar · falta 1 asistencia» | Unchanged: within the rule. |

The screen notices on `E-M01q` and `RW-sueldos-periodo-falta-asistencia(-cel)` keep their full sentence. They are screens, not notifications.

## The web card «Se paga más adelante»

It now counts the same as the phone's «Más adelante» list on `E-D31p`, running periods included: Bs **8.400** (it was Bs 5.015). That is:

| Who | Period | Amount |
| --- | --- | --- |
| Andrea | 1–15 dic | Bs 1.235 |
| Mónica | jue 17 dic | Bs 65 |
| Daniela | 14–20 dic | Bs 390 |
| Andrea | 16–31 dic | Bs 130 |
| Camila | diciembre | Bs 2.800 |
| Paula | diciembre | Bs 3.780 |

Its line reads «Andrea espera 1 asistencia · 5 períodos en curso». Boards: `RW-sueldos-por-periodo` and `RW-sueldos-por-periodo-cel`.

For Implementación, «Se paga más adelante» is the sum of every statement that is not payable yet: closed and waiting on attendance, or still running (to date).
