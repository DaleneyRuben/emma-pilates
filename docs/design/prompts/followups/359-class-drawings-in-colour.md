# Follow-up 359: a colour drawing for each class

Targets: every client and staff board that shows a class in its 48 pt disc, or names a Cadillac class: 58 in `design/client/phone/`, 43 in `design/client/tablet/`, 57 in `design/staff/phone/` and 34 in `design/staff/tablet/`. No board is new. The ten drawings, `class-*.png` (192 × 192, transparent), go to `ill/` of those folders and of `design/system/`.

**The owner approved the drawings and the rule on 2026-12-24.** `docs/design/redesign/kit/dibujos-de-clase.cjs` draws the boards, with no canvas.

- Each drawing is 48 × 48 and fills the disc. The disc, #EFE1DD, and its border do not change.
- One each for Mat (`class-mat`), Reformer (`class-reformer`), Barre (`class-barre`), Prenatal (`class-prenatal`) and 60+ (`class-60`), found by a whole word of the class's name in this order: prenatal, 60+, barre, reformer, mat.
- Any other class takes one of five, `class-general-1` to `class-general-5`: the sum of the character codes of its name, without spaces around it and in lower case, over 5; the remainder plus one is the drawing's number. A class so has the same drawing on every screen and phone. It goes by the name because the bookings and the history carry no class id.
- The studio gives no Cadillac class. In the boards it becomes Barre, or Prenatal in a filter that already has Barre. «Cadillac 1» in `E-H10` is a machine and stays.
- `C03-reservar` shows the five classes.

The white line drawings of the main cards do not change, and the web keeps its own drawings.
