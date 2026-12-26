# Follow-up 382: «Tus invitadas» whole over the tab bar

After [381](./381-gift-box-on-invita.md), from the round's review (2026-12-26). With «Ya regalaste tu clase gratis. El próximo mes tienes otra.», which takes two lines and is common, «Tus invitadas» started half behind the tab bar on a 390 pt phone.

Targets, all in `design/client/phone`: the boards of `C16` at 390 wide and normal type that draw the gift box. None is new.

- **The space under the drawing.** 24 points from the drawing to the title's block, where there were 39.5.
- **The gift box.** 312 × 224 points, where it was 340 × 244. Its top stays at 90 and it stays centred.
- The title and all under it go up 35.5 points. The box stands whole over the bar with one line or two, without a scroll.
- One size for every state, so the drawing never jumps.

## Untouched

Every text, touch target and space under the title. 320 wide (`C16z`), larger type (`C16z2`) and the empty «Tus invitadas» (`C16i2`) keep their drawing. A long code, a small phone and larger type may still scroll. Tablets wait for the owner.

## How it was applied

By script: the drawing's box and the title's top on each board.
