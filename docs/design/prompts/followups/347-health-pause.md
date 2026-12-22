# Follow-up 347: the health pause («Pausa por salud»)

Targets: 116 new boards in `design/client/`, `design/staff/` and `design/web/`. No approved board changed.

Written 2026-12-22, for release 1.7.0. **Drawn, waiting for the owner's approval. No code before it.** This document is what the code is built from: the boards show the screens, and the rules are here.

## Who approved each rule

- **Owner, her 11 rules**: section 1.
- **Owner, decided one by one**: 5, 6, 11, 12, 13, 25.
- **Owner, confirmed from a short list**: 2, 9, 10, 15, 16, 17, 20, 22, 23, 26, 27.
- **Accepted by the orchestrator, not seen one by one by the owner**: 1, 3, 4, 7, 8, 14, 18, 19, 21, 24, 28 and section 6. She can object before the code. They are marked «(orchestrator)».
- **Details that appeared while drawing**: section 7. Nobody has confirmed them yet.

## 1. The owner's rules

1. The administrator or the coordinator grants it from the client's file. The coordinator needs no approval. The client does not request it.
2. It has no maximum length. The end date is required and can be moved earlier or later afterwards.
3. The private note is optional. Only the administrator and the coordinator see it: never an instructor or an assistant, never in a notification.
4. It may start in the past, from the day she stopped coming, if she attended no class after it.
5. It works with any plan, 30-day plans too, and does not spend the normal pause (15 days, once, plans of 90 days or more).
6. The plan gets the same days, and a plan already bought next moves too.
7. Classes booked inside the pause are cancelled and returned. Classes missed since she stopped coming are returned too.
8. The client gets a short notice without the reason.
9. The administrator gets a notice when the coordinator grants one.
10. The client app says «¿Necesitas más tiempo por salud?» with the WhatsApp button.
11. A founder keeps her benefit.

## 2. Dates

**1 (orchestrator). The last paused day is chosen, not the day she returns.** The return day is written under it. Example: «sáb 6 feb» is chosen and the screen says «Puede reservar desde el dom 7 feb».

**2. It may start in the future**, up to the last day of the plan. Example: surgery on Jan 10, granted on Dec 22. She can come until Jan 9.

**3 (orchestrator). A class with no attendance marked counts as not attended.** Only «Asistió» stops the pause from starting on or before that day. The review step lists it as «Sin asistencia marcada». Example: nobody marked the Dec 1 class. If she did come, the instructor marks it and the pause starts on Dec 2.

**4 (orchestrator). The first day can be corrected later**, in «Cambiar pausa», with the same rules. The plan and the returned classes are calculated again. Example: the first day was Nov 28 and should be Dec 5. The Dec 1 class counts as used again and the plan ends 7 days earlier.

Days are counted with both ends. Example: Nov 17 to Dec 20 is 34 days, and a plan that ended on Dec 11 ends on Jan 14.

## 3. Plans

**5. The plan expired after she stopped coming.** It is allowed when the first paused day falls inside that plan. The plan comes back with the days it had left. Example: she stopped on Nov 28, the plan ended on Dec 10, today is Dec 22 and the pause lasts until Jan 6, which is 40 days. The plan ends on Jan 19 and she returns on Jan 7 with the 13 days she had.

**6. It expired and a newer plan has started.**
- She attended no class of the new plan: the pause goes on the old plan and the new one moves by the same days. Example: the new plan started on Dec 11. With 40 days it starts on Jan 20.
- She attended one: the pause can only start after that class, and goes on the new plan.

**7 (orchestrator). The next plan has its payment in review.** It moves too, and starts on the new date once the payment is confirmed. Example: it was going to start on Feb 25. With 20 days it starts on Mar 17.

**8 (orchestrator). Bookings made with the next plan on days it no longer covers** are cancelled and returned, and appear in the review step. Example: a class on Feb 26, when the plan now starts on Mar 17.

**9. A plan with no classes left** can be paused only if at least one is left counting the returned ones. Otherwise: «No le quedan clases en este plan.» Example: 8 of 8 used, but she missed the last 2 because she was ill. Both come back, so it is allowed.

**10. A payment to regularize blocks it** until it is resolved. She loses nothing, because the pause may start in the past. The coordinator reads «Hay un pago por regularizar. Lo resuelve la administradora.» and no amount. The administrator reads «Hay un pago por regularizar. Resuélvelo primero.» and «Ver el pago». Example: it is resolved on Dec 28 and that day the pause is granted from Dec 15.

**23. A founder who already lost her benefit** because the plan expired before the pause was granted gets it back. Example: the plan ended on Dec 10, the system removed the benefit on Dec 18 and the pause is granted on Dec 22 from Nov 28.

## 4. The normal pause (15 days)

**11. Requested and waiting for a decision:** the request is withdrawn by itself and her right is not spent. The review step says so: «Se retira la pausa que pidió». Example: she asked for Jan 7 to 13 for a trip and falls ill on Dec 22. She can ask again later.

**12. Approved and not started:**
- It overlaps the health pause: it is removed, her right is given back and the days it had added are subtracted. The review step says «Se quita su pausa de 15 días». Example: normal Jan 7 to 13 (7 days) and health Dec 22 to Jan 20 (30 days). The plan gets 30 days, not 37.
- It does not overlap: both stay.

**13. Running:** it ends the day before the health pause and counts as used, with the days it lasted. Example: normal Dec 15 to 29, ill from Dec 20. The normal one lasted 5 days.

**14 (orchestrator). «Pausar plan» is not shown to the client during a health pause.** It comes back afterwards if her plan allows it.

## 5. Changing, ending, classes, money and who sees what

**15. She returns early.** The cancelled classes are not booked again, because somebody may have taken the place. She has them in her plan. The plan ends earlier, since only the days used are added. Example: until Feb 6, returns on Jan 25: 13 days less.

**16. «Terminar pausa» counts from today.** Yesterday was the last paused day and she can book today. Before the first day the button is «Quitar pausa»: everything goes back, except the cancelled classes.

**17. Several health pauses in one plan** are allowed, without overlapping. One that ended is not changed: a new one is granted. Example: she returned on Feb 7 and falls ill again on Feb 20.

**18 (orchestrator). Either of them can change or end any pause**, also one the other granted, without approval.

**19 (orchestrator). Notices.**

| When | Who | Title | Text |
|---|---|---|---|
| Granted, or its last day changed | Client | Tu plan está en pausa | Hasta el 20 dic. Ahora vence el 20 mar. |
| Ended or removed by hand | Client | Tu pausa terminó | Ya puedes reservar. |
| The coordinator grants, changes or ends one | Administrator | Andrea Rocha · en pausa hasta el dom 20 dic | Pausa por salud · la dio Ana Méndez |
| It ends on its date | Nobody | | |

For a change the administrator's second line says «la cambió», and for an end «la terminó», with the title «Andrea Rocha · terminó su pausa».

**20. Classes cancelled late**, with the class discounted, are returned too since the first day. Example: she cancelled the Nov 28 class one hour before because of the pain.

**21 (orchestrator). The instructor's pay and the attendance do not change.** The history still says «Faltó», with the class returned.

**22. Nutrition appointments are not touched.**

**24 (orchestrator). «Para contactar»** does not list her during the pause: not for lack of bookings, few classes or a plan about to expire.

**25. The coordinator's renewal bonus** uses the month of the new end date. A month already paid does not change.

**26. Reception** sees «En pausa hasta el dom 20 dic» and the day she can book. No «salud», no note, no link. **The instructor sees nothing.**

**27. The client** never reads «por salud» about her own pause.

**28 (orchestrator). «¿Necesitas más tiempo por salud?»** with «Escríbenos por WhatsApp» is in two places: «Pausar plan», under its rule, and Mi plan when the plan does not allow the normal pause (30 days, or already used).

## 6. Taken as given (orchestrator)

- During the pause she cannot book, join a waitlist or be promoted from one, and she leaves the waitlists of those days, as today. She can book later classes.
- The «tu plan vence» reminder is sent again for the new date.
- The history keeps who granted, changed or ended it, and the dates. The note is never in reports or exported files.
- Health pauses are in the same «Pausas» list, labelled «Por salud».

## 7. Details that appeared while drawing

- The last paused day cannot be before yesterday, so she can book today at the earliest.
- With one studio number «Escríbenos por WhatsApp» opens the chat. With one number per branch it opens El estudio (C29b), where she chooses.
- The review step shows only the rows that apply, always in this order: end of the plan, next plan, normal pause, returned classes, cancelled bookings, waitlists, notice.
- The note can be edited in «Cambiar pausa». A change that touches only the first day or the note sends the client nothing.
- The administrator's notice moves to «Ya revisados» when she opens it. The web has no notices page: there she finds the pause in Pausas · Decididas.
- On the web the coordinator's file gets an «Acciones» section with only «Pausa por salud».

## Boards

| Step | Staff app | Web (`RW-pausa-salud…`, each with its `-cel`) |
|---|---|---|
| Entry in the file | E-C17 coordinator, E-C17a administrator | `` , `-coordinadora` |
| Blocked | E-C17b no classes, E-C17c and E-C17d payment | `-sin-clases`, `-pago-coordinadora`, `-pago` |
| Loading, load error | E-C17e, E-C17f | `-cargando`, `-error` |
| Dates and note | E-C18, E-C18a, E-C18b, E-C18c | `-fechas`, `-fechas-completas`, `-fechas-error` |
| Review | E-C19; E-C19a normal pause removed and next plan; E-C19b normal pause running; E-C19c request withdrawn; E-C19d expired plan and newer plan | `-revisar`, `-revisar-plan-siguiente` |
| Review, errors | E-C19e not saved, E-C19f she came to a class | `-revisar-error` |
| Paused file and list | E-C20, E-C20a, E-C20b reception, E-C20c list, E-C20d future | `-dada`, `-en-curso`, `-en-curso-coordinadora`, `-futura`, `-lista` |
| Detail | E-C21, E-C21a future, E-C21b ended | inside the file |
| Change | E-C22, E-C22a later, E-C22b earlier, E-C22c first day | `-cambiar`, `-cambiar-revisar` |
| End or remove | E-C23, E-C23a remove, E-C23b error | `-terminar`, `-terminar-error`, `-quitar` |
| Pausas list | E-D45 | `-decididas` |
| Administrator's notice | E-F33 | no notices page |

The web uses the same rows and words as the app for E-C19a to E-C19d and E-C22b and E-C22c.

Client app: C02q Inicio, C03q Reservar, C04q class detail, C12u Mi plan paused, C12v and C12w Mi plan with «Escríbenos», C12x and C12y Pausar plan with «Escríbenos», C19q notices. Tablet: 12Tw, 12Tx, 12Ty, 19Tq.

The new boards win over the older ones where they differ: every file with a plan gets the entry of E-C17 or E-C17a, Pausar plan is C12x or C12y, and Mi plan without the normal pause is C12v or C12w.

## Sizes

- **Staff phone**: every screen. **Staff tablet**: the main step of each flow has a board. The other states put the phone's content in the same right panel, and a sheet becomes the centred dialog of E-C18bT and E-C23T. **Landscape and Android tablet**: E-C19 and E-C20; the rest only gets wider.
- **Client tablet**: Mi plan in the three frames, Pausar plan and the notices upright.
- **No new drawing needed**: Inicio, Reservar and the class detail on the client tablet already have a paused state. Only its date changes.
- **Web**: laptop and phone for every state.
- **Instructor and nutritionist**: nothing changes in any size.

## How the boards are made

- Apps: `kit/salud/`. `kit/marca.cjs --convertir` draws them after the approved boards. The client's start from approved boards and change only the lines the pause changes.
- Web: `boards/web/31-pausa-salud.cjs`, with the client's file of `30-clientas.cjs`.
