# Follow-up 376: the guest's arch on short phones, and the ground of every board

After [375](./375-icon-strokes-and-the-class-drawing.md), from the screens of the apps beside their boards (2026-12-25).

Targets: `C02f9` and `C02f10` in `design/client/phone`, and the ground of the app and admin web boards. None is new.

## Inicio with a guest class: the button whole above the tab bar

On an iPhone SE the tab bar covered half of «Reservar mi clase gratis». The board had drawn no status bar, which is why it seemed to fit.

- The arch gives up the missing height and keeps its proportions, 190 : 252. The drawing inside is the same one, smaller with its arch. Nothing else on the screen moves.
- On 375 × 667 it is 144 points wide instead of 190. On 320 × 568 it is 88 instead of 120.
- It never goes under 88 points, where the woman stops reading. Below that the page scrolls.
- The rule looks at the room left, so larger type and a tall system bar shrink the arch too: 115 points on an SE at 1.3 times the type size, 156 on 360 × 740 with Android's three buttons. On 390 × 844, 402 × 874 and 360 × 800 nothing changes.
- `C02f9` and `C02f10` now leave the status bar's room at the top.

## The ground's two soft blobs

[374](./374-white-second-plan-and-fixes-seen-on-devices.md) left open which size stays. The owner answered on 2026-12-25: the apps' own. The code does not change; the boards now draw what the code does.

- **Both apps, phone and tablet:** rose at the top right, 74 % × 24 % of the screen; sand at the bottom left, 84 % × 26 %. On a board longer than its device the sizes are those of the device. Boards that had only the rose one now have both.
- **Admin web:** from 1024 points wide, 62 % × 264 px and 70 % × 264 px; under that, 110 % × 360 px both.
- **Not touched:** the public pages, which match their own site; the samples in `design/system/catalogo-1-7-0` and `design/system/marca-344`, a record of what was shown; the notification boards, over the phone's wallpaper; and the panels at the foot of a card.

## How it was applied

By script, only the two gradients of each ground. A second script checked that nothing else in those files changed. `kit/shell.cjs` draws the same ground for new boards.
