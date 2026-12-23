# Follow-up 347: the health pause («Pausa por salud»)

Targets: 143 new boards in `design/client/`, `design/staff/` and `design/web/`. Six approved boards change: `C28`, `28T`, `C12e`, `C02g`, `C03g` and `C03p` (rules 28, 46 and 47).

Written 2026-12-22, for release 1.7.0. **The owner approved all of it on 2026-12-22. Not built yet.** This document is what the code is built from: the boards show the screens, and the rules are here.

## Who approved each rule

- **Owner, her 11 rules**: section 1.
- **Owner, decided one by one**: 5, 6, 11, 12, 13, 25.
- **Owner, confirmed from a short list**: 2, 9, 10, 15, 16, 17, 20, 22, 23, 26, 27.
- **Owner, later on 2026-12-22**: the client asks through WhatsApp only, with no form in the app; 28 and 46 to 51.
- **Accepted by the orchestrator, not seen one by one by the owner**: 1, 3, 4, 7, 8, 14, 18, 19, 21, 24, 29 to 45 and section 6. She approved the boards as a whole. They are marked «(orchestrator)».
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
10. The client app says «¿Necesitas más tiempo por salud?» with a way to write by WhatsApp (place and form: case 28).
11. A founder keeps her benefit.

## 2. Dates

**1 (orchestrator). The last paused day is chosen, not the day she returns.** The return day is written under it. Example: «sáb 6 feb» is chosen and the screen says «Puede reservar desde el dom 7 feb».

**2. It may start in the future**, up to the last day of the plan. Example: surgery on Jan 10, granted on Dec 22. She can come until Jan 9.

**3 (orchestrator). A class with no attendance marked counts as not attended.** Only «Asistió» stops the pause from starting on or before that day. The review step lists it as «Sin asistencia marcada». Example: nobody marked the Dec 1 class. If she did come, the instructor marks it and the pause starts on Dec 2.

**4 (orchestrator). The first day can be corrected later**, in «Cambiar pausa», with the same rules. The plan and the returned classes are calculated again. Example: the first day was Nov 28 and should be Dec 5. The Dec 1 class counts as used again and the plan ends 7 days earlier.

**29 (orchestrator). How far back.** The coordinator may start a pause up to 60 days before today. Earlier days are crossed out in her calendar, and touching one says why: «Antes del lun 28 sep, solo la administradora puede empezarla.» The administrator has no such limit. Example: on Nov 27 the coordinator's first possible day is Sep 28. If the pause started earlier, she may still change its last day, but not its first (E-C22e).

**30 (orchestrator). She came this morning.** The pause starts tomorrow at the earliest. If she already came back and attended before anybody registered the pause, it cannot start before that class.

**31 (orchestrator). The last paused day** may be yesterday or later. Example: she comes back today and the pause is registered today, until yesterday.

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

**23. A founder who already lost her benefit** because the plan expired before the pause was granted gets it back. Example: the plan ended on Dec 10, the system removed the benefit on Dec 18 and the pause is granted on Dec 22 from Nov 28. If she bought at the normal price in between, the benefit applies from her next purchase, with no refund. The review step adds the row «Recupera su membresía fundadora».

**32 (orchestrator). Returning early moves the next plan back** by the same days, also if it was bought during the pause. It never starts before its original date. Example: the next plan was going to start on Jan 8 and the pause is 14 days shorter: it starts on Dec 25.

**33 (orchestrator). The next plan moves by the days the current one really gets longer.** Example: a health pause of 30 days replaces an approved normal one of 7. The next plan moves 23 days from the date it has today.

**34 (orchestrator). A plan at 0 with a booking after the pause** counts as having a class left.

**35 (orchestrator). The payment is observed while she is paused.** The pause can be ended or shortened, not made longer until it is regularized: «Hay un pago por regularizar. Puedes acortar la pausa, no alargarla.»

**36 (orchestrator). The sale is voided:** the pause ends with the plan.

**37 (orchestrator). Only paid plans** can be paused, a single class included. A guest class and a courtesy access cannot.

## 4. The normal pause (15 days)

**11. Requested and waiting for a decision:** the request is withdrawn by itself and her right is not spent. The review step says so: «Se retira la pausa que pidió». Example: she asked for Jan 7 to 13 for a trip and falls ill on Dec 22. She can ask again later.

**12. Approved and not started:**
- It overlaps the health pause: it is removed, her right is given back and the days it had added are subtracted. The review step says «Se quita su pausa de 15 días». Example: normal Jan 7 to 13 (7 days) and health Dec 22 to Jan 20 (30 days). The plan gets 30 days, not 37.
- It does not overlap: both stay.

**13. Running:** it ends the day before the health pause and counts as used, with the days it lasted. Example: normal Dec 15 to 29, ill from Dec 20. The normal one lasted 5 days.

**14 (orchestrator). «Pausar plan» is not shown to the client during a health pause.** It comes back afterwards if her plan allows it. It is not shown either while a health pause waits to start.

**38 (orchestrator). A normal pause that the health pause removed** comes back only with «Quitar pausa», and only if it had been approved. It does not come back when the health pause is changed or ended. A withdrawn request does not come back.

**39 (orchestrator). A normal pause covered from its first day** by the health pause is removed and she gets her right back, although it had started.

**40 (orchestrator).** If the plan reaches the first paused day only thanks to the days of a normal pause that would be removed, the health pause cannot start on that day.

## 5. Changing, ending, classes, money and who sees what

**15. She returns early.** The cancelled classes are not booked again, because somebody may have taken the place. She has them in her plan. The plan ends earlier, since only the days used are added. Example: until Feb 6, returns on Jan 25: 13 days less.

**41 (orchestrator). She returns early and has a booking her plan no longer covers.** It is cancelled and returned, and the review step shows it before confirming. Example: the plan was going to end on Jan 19 and now ends on Jan 10. The class of Jan 12 is cancelled.

**16. «Terminar pausa» counts from today.** Yesterday was the last paused day and she can book today. Before the first day, and also on the first day, the button is «Quitar pausa»: everything goes back, except the cancelled classes. On the first day the dialog says «Empezó hoy. Su plan queda como antes.»

**42 (orchestrator). Correcting the first day makes a class count again and she already spent it:** it is not allowed. «Ya usó esa clase: cancela antes una reserva.»

**43 (orchestrator). An instructor marks «Asistió» on a class that was returned.** The mark is saved and nothing moves. It is fixed in «Cambiar pausa».

**17. Several health pauses in one plan** are allowed, without overlapping. One that ended is not changed: a new one is granted. Example: she returned on Feb 7 and falls ill again on Feb 20.

**18 (orchestrator). Either of them can change or end any pause**, also one the other granted, without approval.

**19 (orchestrator). Notices.**

| When | Who | Title | Text |
|---|---|---|---|
| Granted | Client | Plan en pausa | Tu plan está en pausa hasta el 6 feb. |
| Granted for later | Client | Plan en pausa | Tu plan estará en pausa del 10 ene al 6 feb. |
| Its dates change | Client | Pausa cambiada | Tu plan está en pausa hasta el 20 feb. |
| Ended by hand | Client | Pausa terminada | Tu pausa terminó: ya puedes reservar. |
| Removed before it starts | Client | Pausa quitada | Tu plan ya no tendrá pausa. |
| Her founder's benefit comes back | Client | Membresía fundadora | Tu membresía fundadora sigue activa. |
| The coordinator grants one | Administrator | Plan en pausa | Camila puso en pausa el plan de Valeria hasta el 6 feb. |
| The coordinator changes one | Administrator | Pausa cambiada | Camila cambió la pausa de Valeria: hasta el 20 feb. |
| The coordinator ends or removes one | Administrator | Pausa terminada | Camila terminó la pausa de Valeria. |
| It ends on its date, or only the note changes | Nobody | | |

The administrator's lock screen never shows the client's name, only «Pausa de un plan · Abre la app para verla».

**20. Classes cancelled late**, with the class discounted, are returned too since the first day. Example: she cancelled the Nov 28 class one hour before because of the pain.

**21 (orchestrator). The instructor's pay and the attendance do not change.** The history still says «Faltó», with the class returned.

**22. Nutrition appointments are not touched.**

**24 (orchestrator). «Para contactar»** does not list her during the pause: not for lack of bookings, few classes or a plan about to expire. The paused days do not count for any of its deadlines.

**44 (orchestrator). The automatic messages of her first 90 days** are not sent during the pause and move by the same days.

**45 (orchestrator). Money and data.** Finance spreads the income of the plan over its new days. Closing the account deletes the note.

**25. The coordinator's renewal bonus** uses the month of the new end date. A month already paid does not change.

**26. Reception** sees «En pausa hasta el dom 20 dic» and the day she can book. No «salud», no note, no link. If it has not started: «En pausa del lun 7 al dom 20 dic» and the same second line. **The instructor sees nothing.**

**27. The client** never reads «por salud» about her own pause.

**28 (owner, 2026-12-22). «¿Necesitas más tiempo por salud? Escríbenos»** is in one place: Perfil › El estudio › «Cómo funciona el estudio» (C28, 28T), a small line under the pause rule. «Escríbenos» is a text link in the existing style, with 44 points to touch and no button. Mi plan and «Pausar plan» do not have it, so they stay as in 1.7.0. A guest does not see it, since she does not see the plan rules (C28b).

The rule itself now reads «Pausa tu plan una vez» / «En planes de 90 días, hasta 15 días. Tu plan se alarga.», because 30-day plans have no normal pause.

With one WhatsApp number in the studio the link opens the chat. With several it opens «El estudio» (C29b), where all of them are listed with their branch.

**46 (owner, 2026-12-22). The label of the Mi plan card** says «En pausa» while a pause is running, normal or health (C12e, C12z, 12Tw). Before the first day it stays «Activo» (C12d), or «Por vencer» when that applies. Perfil and Inicio show no «Activo» label, so no approved board changes there (Perfil near the end of a plan: rule 48). The staff file and the web already follow this rule.

**47 (owner, 2026-12-22). The dates on Inicio and Reservar.** A pause of either kind that has started reads «Hasta el dom 29 nov» (C02g, C03g, C03p, C02w, C03w, 02Tr, 03Tq). One that has not started reads «Del mar 1 al jue 3 dic» (C03j). Only the date text changes.

**48 (owner, 2026-12-22). Perfil.** The plan card says «En pausa» instead of «Por vencer» while a pause of either kind runs (C18w, 18Tw). When it would show no label, it still shows none.

**49 (owner, 2026-12-22). Removing a health pause gives the 15-day pause back.** If granting it had removed an approved 15-day pause, the dialog has the row «Vuelve su pausa de 15 días» with its dates below, «lun 30 nov al sáb 5 dic», after the end of the plan and the next plan (E-C23e, E-C23eT, `-quitar-vuelve-pausa`). The end of the plan counts those days again.

**50 (owner, 2026-12-22). Only a courtesy plan or a guest pass.** «Pausa por salud» opens with «No tiene un plan pagado.» and nothing else (E-C17g, `-sin-plan-pagado`).

**51 (owner, 2026-12-22). «Ya usó esa clase: cancela antes una reserva.»** shows on the dates step, above the button, because the server refuses before there is a review (E-C22f, `-cambiar-error`).

WhatsApp opens with this message written, and she can change it before sending: «Hola, soy Gilian Torres. Quiero consultar por una pausa más larga para mi plan.» It says nothing about her health. Today `studio-links.ts` opens WhatsApp with no text, so the message is new work in the app.

## 6. Taken as given (orchestrator)

- During the pause she cannot book, join a waitlist or be promoted from one, and she leaves the waitlists of those days, as today. She can book later classes.
- The «tu plan vence» reminder is sent again for the new date.
- The history keeps who granted, changed or ended it, and the dates. The note is never in reports or exported files.
- Health pauses are in the same «Pausas» list, labelled «Por salud».

## 7. Details that appeared while drawing

- The review step shows only the rows that apply, always in this order: end of the plan, next plan, normal pause, founder's benefit, returned classes, cancelled bookings, waitlists, notice. Each change shows the same rows.
- The note can be edited in «Cambiar pausa». A change of the note alone sends nothing; any change of dates does.
- For a pause granted before 60 days ago, the coordinator reads «Lo cambia la administradora» under the first day.
- An expired plan also gets «Pausa por salud» in the client's file, since rule 5 brings it back. A client who never had a plan does not.
- Until the first day of either pause the client's file and the lists say «Activa», with the dates of the pause below.
- On the web an ended pause is read in Pausas · Decididas.
- The administrator's notice moves to «Ya revisados» when she opens it. The web has no notices page: there she finds the pause in Pausas · Decididas.
- On the web the coordinator's file gets an «Acciones» section with only «Pausa por salud».

## Boards

| Step | Staff app | Web (`RW-pausa-salud…`, each with its `-cel`) |
|---|---|---|
| Entry in the file | E-C17 coordinator, E-C17a administrator | `` , `-coordinadora` |
| Blocked | E-C17b no classes, E-C17g no paid plan, E-C17c and E-C17d payment | `-sin-clases`, `-sin-plan-pagado`, `-pago-coordinadora`, `-pago` |
| Loading, load error | E-C17e, E-C17f | `-cargando`, `-error` |
| Dates and note | E-C18, E-C18a, E-C18b, E-C18c; E-C18d coordinator, over 60 days; E-C18e administrator, over 60 days | `-fechas`, `-fechas-completas`, `-fechas-error`, `-fechas-antigua-coordinadora` |
| Review | E-C19; E-C19a normal pause removed and next plan; E-C19b normal pause running; E-C19c request withdrawn; E-C19d expired plan and newer plan | `-revisar`, `-revisar-plan-siguiente` |
| Review, errors | E-C19e not saved, E-C19f she came to a class | `-revisar-error` |
| Paused file and list | E-C20, E-C20a, E-C20b reception, E-C20c list, E-C20d future | `-dada`, `-en-curso`, `-en-curso-coordinadora`, `-futura`, `-lista` |
| Detail | E-C21, E-C21a future, E-C21b ended | inside the file while it runs |
| Change | E-C22, E-C22a later, E-C22b earlier with a booking not covered, E-C22c first day, E-C22d earlier with a next plan, E-C22e started over 60 days ago, E-C22f class already spent, E-C22g payment | `-cambiar`, `-cambiar-revisar`, `-cambiar-revisar-antes`, `-cambiar-antigua-coordinadora`, `-cambiar-error` |
| End or remove | E-C23, E-C23a remove, E-C23b error, E-C23c booking not covered, E-C23d next plan, E-C23e remove with the 15-day pause back | `-terminar`, `-terminar-plan-siguiente`, `-terminar-error`, `-quitar`, `-quitar-vuelve-pausa` |
| Pausas list | E-D45 | `-decididas` |
| Administrator's notice | E-F33 | no notices page |

The web uses the same rows and words as the app for the states of the app that have no board of their own there.

Client phone: `C02w-inicio-en-pausa`, `C03w-reservar-en-pausa`, `C04w-detalle-en-pausa`, `C12z-mi-plan-en-pausa`, `C18w-perfil-en-pausa`, `C19q-notificaciones-pausa`, `C19r-notificaciones-pausa-terminada`. Tablet: `02Tr-inicio-en-pausa`, `03Tq-reservar-en-pausa`, `12Tw-mi-plan-en-pausa`, `18Tw-perfil-en-pausa`, `19Tq` and `19Tr` notices. Changed: `C28`, `28T` (the rule and the line) and `C12e` (the label).

The new boards win over the older ones where they differ: every file with a plan gets the entry of E-C17 or E-C17a.

## Sizes

- **Staff phone**: every screen. **Staff tablet**: the main step of each flow has a board. The other states put the phone's content in the same right panel, and a sheet becomes the centred dialog of E-C18bT and E-C23T. **Landscape and Android tablet**: E-C19 and E-C20; the rest only gets wider.
- **Client tablet**: Mi plan in the three frames; Inicio, Reservar, Perfil and the notices upright.
- **No new drawing needed**: the class detail on the client tablet already has a paused state (04Tk4). Only its date changes.
- **Web**: laptop and phone for every state.
- **Instructor and nutritionist**: nothing changes in any size.

## How the boards are made

- Apps: `kit/salud/`. `kit/marca.cjs --convertir` draws them after the approved boards. The client's start from approved boards and change only the lines the pause changes.
- Web: `boards/web/31-pausa-salud.cjs`, with the client's file of `30-clientas.cjs`.
