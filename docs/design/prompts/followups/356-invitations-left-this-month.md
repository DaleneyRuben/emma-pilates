# Follow-up 356: she invites as many friends as she wants, and the studio sets how many free classes she gives a month

Targets:

- «Invita a una amiga» is drawn again in every board of `C16` and `16T`, phone and tablet, and `C16s` and `16Ts` become «Tus invitadas», with `C16i2` and `16Ti2` for nobody yet (both new).
- New in `design/client/phone/`: `C16m`, `C16u`, `C16u2`, `C16n` (a 20-letter code), `C16z` (320 pt) and `C16z2` (large type). New in `design/client/tablet/`: `16Tv` (held sideways), `16Tm`, `16Tu`, `16Tu2`.
- `design/system/ill/`: new `friends.png`, the two friends (2960 × 910, transparent).
- One sentence changes in `C28`, `C28b`, `28T`, `28Tb`, `C01b8`, `CW01b` and in the message of `C16g`.
- `design/web/`: `RW-ajustes-reglas` and its boards `-guardado`, `-guardar-error`, `-conflicto`, `-sin-tope`, `-errores` and `-coordinadora`, each with its phone board (`-cel`). A tablet held upright uses the phone's design and a tablet held sideways the computer's.

Written 2026-12-24 for the owner's decision of that day (R22), and corrected the same day: what the month limits is the free classes, not the friends. **The owner approved the new screen, its texts and the other changes on 2026-12-24.** Two scripts draw it, with no canvas: `docs/design/redesign/kit/invitaciones-del-mes.cjs` the single sentences and the web, starting from the approved boards; `invita-dos-amigas.cjs`, beside it, the boards of the new screen, from the approved sheets.

The share message, the link's page and the copied code's sheet promised the free class to every friend.

## «Invita a una amiga»

The whole screen changes: a pink circle and two friends in the cobra pose, facing each other, take the top from the screen's edge. There is no «Invita a una amiga» title, no «Cómo funciona» and no list. Everything scrolls together, the back control too.

- Title «Gana una clase por cada amiga» and under it «Cuando compre su primer plan.». She earns it for every new friend who buys her first plan, with a free class or without one.
- One white card: the code, «Copiar» and «Editar». From nine letters, or in large type, the code takes a row of its own with both actions centred under it. Inside the 30 days there is no «Editar», and under the card reads «Podrás cambiarlo de nuevo el sáb 23 ene».
- «Compartir tu código» is always there with a paid plan. The month never stops her.
- Under the button, the line of the month:
  - «Tu próxima amiga recibe 1 clase gratis.» or «Tus próximas 3 amigas reciben 1 clase gratis cada una.». It is how many are left, not the month's number.
  - With none left, «Ya regalaste tu clase gratis. El próximo mes tienes otra.» or «Ya regalaste tus 3 clases gratis. El próximo mes tienes más.». The number is how many she gave, which can be more than a number lowered since.
- With no paid plan (`C16h`, `16Th`): «Se activa cuando compres un plan.» beside the code, «Comprar un plan», and «Con un plan, tu próxima amiga recibe 1 clase gratis.», the same sentence whatever the month's number.
- Last, the row «Tus invitadas» with how many. With nobody invited it has no number, and with no paid plan either it is not there.
- Loading and failed (`C16l`, `C16l2`) keep the friends and the title.

Measures, from the top of the screen, with the back control at 62 pt on a phone and 34 on a tablet:

|                      | 390 × 844     | 320 × 568     | Tablet on its side | Tablet upright |
| -------------------- | ------------- | ------------- | ------------------ | -------------- |
| Each friend          | 370 × 227.5   | 243 × 150     | 510 × 313          | 592 × 364      |
| Friends, top         | 124           | 58            | 40                 | 110            |
| Circle, size and top | 480, -164     | 394, -196     | 1100, -790         | 1010, -590     |
| Title (Oranienbaum)  | 44, two lines | 36, two lines | 56, one line       | 68, two lines  |
| Code and button      | screen - 48   | screen - 32   | 460, centred       | 460, centred   |

The circle's gradient runs at 200° through #C8A09D, #DABDB8 (60 %) and #EFE1DD. The code is Crimson Pro 28, or 24 at 320 pt, 26 from nine letters and 21 from fifteen, spaced 0.04 em. The title grows up to 1.2 times with the phone's text size.

## «Tus invitadas»

- A screen of its own, back to «Invita a una amiga». The rows and states are the ones of `C16s`, in a centred 640 pt column on a tablet.
- «Ganaste 1 clase» when the class is won, not whenever she bought. A friend without the free class reads like the others: «No recibió la clase gratis.» goes, on the screen and for a screen reader (owner, 2026-12-24).
- With nobody: the two friends whole and «Aún no invitaste a nadie.».

## The message, the page and the copied code

- Message: «Únete a Emma Pilates Studio con mi código LUCIA.» and the link.
- The page keeps its two versions, `CW01` and `CW01d`. The first is only for a host with a paid plan and a free class left this month.
- The link's preview in WhatsApp never promises the class: «Lucía te invita a Emma Pilates Studio» and «Usa su código LUCIA al crear tu cuenta.». It is made when the message is sent and stays in the chat.
- Copied code: «Usa su código al crear tu cuenta.», for every Client's code.

## Inicio of the friend with no free class

It stays as today, with no notice about the month (owner, 2026-12-24). `C02j`, for a host who had no plan, does not change.

## The other sentences

- «Cómo funciona el estudio»: «Con un plan, regalas 1 clase gratis por mes.» or «Con un plan, regalas 3 clases gratis por mes.».
- Inicio's shortcuts, which only a screen reader says, so no board shows them: «Comparte tu código» in place of «Invita a una amiga a una clase gratis», and «Agenda tu cita» in place of «Agenda tu cita del mes».

## Web, «Reglas del estudio»

- Field «Clases gratis que cada clienta puede regalar por mes», under the days a Client can book ahead, with «Una por amiga.». A whole number from 1 to 10; otherwise «Entre 1 y 10 clases.».
- It counts from when it is saved until it is changed, and only for friends who register after that. It gives nobody a class and takes none away.
- «Reglas fijas» loses only «1 invitación al mes»; «+1 clase cuando la amiga compra» stays.
- The Coordinator reads it, «1 clase» or «3 clases», and does not change it.

## Untouched

The promotions drawn in `C02p`, `C02v`, `02Tp`, `02Tp2` and `02Tv` are sample content that the studio writes, not text of the app.
