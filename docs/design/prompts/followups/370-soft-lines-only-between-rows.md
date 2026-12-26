# Follow-up 370: soft lines, only between the rows of a list

Decided by the owner on 2026-12-25 (option A), after testing 1.7.0 on an iPhone. It replaces the line decisions of [344u](./344u-brand-book-finished-blocks-everywhere.md) and of any other 344 follow-up named here: the line under a heading, the line that closes a block, and the lines around a fact.

Targets: every board of `client/phone`, `client/tablet`, `staff/phone`, `staff/tablet` and `web`.

## The problem

Every list had a line under its heading, one between every two rows and one at the end. A single message sat between two lines as well. The first view of the app boards drew 5,588 of them.

## The rule

1. A line only separates two rows of the same list. Never under a heading, before the first row or after the last one.
2. It is `#EADAD6`, 1 px, and starts where the text starts, not under the icon.
3. A single message, a block beside a card and a list of label and value have no lines. Space separates them: 16 px at least between two blocks that lost theirs.
4. A list of amounts keeps one line, above its total.

## What stays untouched

The web's tables, the schedule grid and the side menu; a fixed footer's own line; calendars and day strips; the upright line between a tablet's two columns; the borders of cards, fields and buttons; the phone's own screens and the studio's promotion images. Copy, order, colours and drawings.

## How it was applied

`docs/design/redesign/kit/lineas-y-textos.cjs`, once, over the 3,261 boards. Lines in scope: 10,981 before, 3,890 after. `revisar-lineas-y-textos.cjs` opens every board before and after and finds the same copy, order, colours and drawings in all of them.
