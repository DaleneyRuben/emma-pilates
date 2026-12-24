# Follow-up 356: she invites as many friends as she wants, and the studio sets how many free classes she gives a month

Targets:

- New in `design/client/phone/`: `C16m`, `C16u`, `C16u2`, `C02j2`. New in `design/client/tablet/`: `16Tm`, `16Tu`, `16Tu2`, `02Tj2`.
- Three sentences of «Cómo funciona» change in the 17 boards of `C16` that draw it, and in `16T`, `16Ts`, `16Th` and `16Th2`.
- One sentence changes in `C28`, `C28b`, `28T`, `28Tb`, `C01b8`, `CW01b` and also in the message of `C16g`.
- `design/web/`: `RW-ajustes-reglas` and its boards `-guardado`, `-guardar-error`, `-conflicto`, `-sin-tope`, `-errores` and `-coordinadora`, each with its phone board (`-cel`). A tablet held upright uses the phone's design and a tablet held sideways the computer's.

Written 2026-12-24 for the owner's decision of that day (R22), and corrected the same day: what the month limits is the free classes, not the friends. **The boards wait for the owner's approval.** Drawn by `docs/design/redesign/kit/invitaciones-del-mes.cjs`; no canvas. It starts from the approved boards and draws no new piece.

The share message, the link's page and the copied code's sheet promised the free class to every friend, and nobody told the one who had none.

## «Invita a una amiga»

- With a paid plan, «Compartir tu código», «Copiar» and «Editar código» are always there. The month never stops her.
- Step 2: «Tu amiga lo usa al crear su cuenta.». Step 3: «Si compra su primer plan, puedes ganar una clase.».
- The last line of «Cómo funciona» comes from the number:
  - With one left: «Este mes regalas 1 clase gratis.» or «Este mes regalas 3 clases gratis.». It is the month's number, not how many are left.
  - With none left: «Ya regalaste tu clase gratis de este mes. Puedes seguir invitando.» or «Ya regalaste tus 3 clases gratis de este mes. Puedes seguir invitando.». The number is how many she gave, which can be more than a number lowered since.
  - With no paid plan (`C16h`, `16Th`): «Con un plan, regalas 1 clase gratis por mes.», whether or not she gave this month's.
- A friend without the class keeps today's row, «No recibió la clase gratis.».

## The message, the page and the copied code

- Message: «Únete a Emma Pilates Studio con mi código LUCIA.» and the link.
- The page keeps its two versions, `CW01` and `CW01d`. The first is only for a host with a paid plan and a free class left this month.
- The link's preview in WhatsApp never promises the class: «Lucía te invita a Emma Pilates Studio» and «Usa su código LUCIA al crear tu cuenta.». It is made when the message is sent and stays in the chat.
- Copied code: «Usa su código al crear tu cuenta.», for every Client's code.

## Inicio of the friend with no free class

The notice of `C02j` with its true reason and no name: «Las clases gratis de noviembre ya se dieron» and «Esta vez tu cuenta no incluye la clase gratis.». The month is the one she registered in, so it stays true after it ends. It shows until she has a plan. `C02j` stays for a host who had no plan.

## The other sentences

- «Cómo funciona el estudio»: «Con un plan, regalas 1 clase gratis por mes.» or «Con un plan, regalas 3 clases gratis por mes.».
- Inicio's shortcuts, which only a screen reader says, so no board shows them: «Comparte tu código» in place of «Invita a una amiga a una clase gratis», and «Agenda tu cita» in place of «Agenda tu cita del mes».

## Web, «Reglas del estudio»

- Field «Clases gratis que cada clienta puede regalar por mes», under the days a Client can book ahead, with «Una por amiga.». A whole number from 1 to 10; otherwise «Entre 1 y 10 clases.».
- It counts from when it is saved until it is changed, and only for friends who register after that. It gives nobody a class and takes none away.
- «Reglas fijas» loses only «1 invitación al mes».
- The Coordinator reads it, «1 clase» or «3 clases», and does not change it.

## Untouched

The promotions drawn in `C02p`, `C02v`, `02Tp`, `02Tp2` and `02Tv` are sample content that the studio writes, not text of the app.

## Waiting for the owner

Whether the host earns her class for every friend who buys, or only for those who got a free class. Until then step 3 says «puedes ganar». «+1 clase cuando la amiga compra», in «Reglas fijas», is today's text and also depends on the answer.
