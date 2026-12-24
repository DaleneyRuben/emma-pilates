# Follow-up 356: an invitation is promised only while the month has one left, and the studio sets how many

Targets:

- New in `design/client/phone/`: `C16m`, `C16u`, `C16u2`, `C02j2`. New in `design/client/tablet/`: `16Tm`, `16Tu`, `16Tu2`, `02Tj2`.
- One sentence changes in `C16g`, `CW01b`, `C01b8`, `C28`, `C28b`, `28T` and `28Tb`.
- `design/web/`: `RW-ajustes-reglas` and its boards `-guardado`, `-guardar-error`, `-conflicto`, `-sin-tope`, `-errores` and `-coordinadora`, each with its phone board (`-cel`). A tablet held upright uses the phone's design and a tablet held sideways the computer's.

Written 2026-12-24 for the owner's decision of that day (R22). **The boards wait for the owner's approval.** Drawn by `docs/design/redesign/kit/invitaciones-del-mes.cjs`; no canvas. It starts from the approved boards and draws no new piece.

A host invites one friend each calendar month. The share message, the link's page and the copied code's sheet promised the free class to the second one too, and nobody told her that she had none.

## «Invita a una amiga»

- The limit line comes from the number: «Puedes invitar a una amiga por mes.» or «Puedes invitar hasta 3 amigas por mes.». It is the same with no plan (`C16h`, `16Th`).
- With the month used, the rose card keeps the code and says «Ya invitaste este mes. Puedes volver a invitar desde el 1 de diciembre.», or «Ya invitaste a 3 amigas este mes. Puedes volver a invitar desde el 1 de diciembre.». The number is how many she invited. «Copiar», «Editar código» and «Compartir tu código» are not there, as on `C16h`; the code keeps its letter.

## The message, the page and the copied code

- Message: «Únete a Emma Pilates Studio con mi código LUCIA.» and the link.
- The page keeps its two versions, `CW01` and `CW01d`. The first is only for a host with a paid plan and an invitation left this month.
- Copied code: «Usa su código al crear tu cuenta.», for every Client's code.

## Inicio of the friend with no free class

The notice of `C02j` with its true reason and no name: «Las invitaciones de noviembre ya se usaron» and «Esta vez tu cuenta no incluye la clase gratis.». The month is the one she registered in, so it stays true after it ends. It shows until she has a plan. `C02j` stays for a host who had no plan.

## The other sentences

- «Cómo funciona el estudio»: «Con un plan, una amiga por mes.» or «Con un plan, hasta 3 amigas por mes.».
- Inicio's shortcuts, which only a screen reader says, so no board shows them: «Una amiga por mes» or «Hasta 3 amigas por mes» in place of «Invita a una amiga a una clase gratis», and «Agenda tu cita» in place of «Agenda tu cita del mes».

## Web, «Reglas del estudio»

- Field «Amigas que cada clienta puede invitar por mes», under the days a Client can book ahead, with «Cada una toma una clase gratis.». A whole number from 1 to 10; otherwise «Entre 1 y 10 amigas.».
- It counts from when it is saved until it is changed.
- «Reglas fijas» loses only «1 invitación al mes».
- The Coordinator reads it, «1 amiga» or «3 amigas», and does not change it.

## Untouched

The promotions drawn in `C02p`, `C02v`, `02Tp`, `02Tp2` and `02Tv` are sample content that the studio writes, not text of the app.

## Rules settled on 2026-12-24

- With the month used, the card offers no button: she cannot share, copy or edit the code until the next month.
- The link's preview in WhatsApp never promises the class. It always says «Lucía te invita a Emma Pilates Studio» and «Usa su código LUCIA al crear tu cuenta.», because it is made when the message is sent and stays in the chat.
- A new number counts only for friends who register after it is saved. It gives nobody a class and takes none away.
- With the month used and no paid plan, she sees `C16h`, «Se activa cuando compres un plan.»: the plan comes first.
