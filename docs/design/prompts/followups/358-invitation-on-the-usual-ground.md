# Follow-up 358: «Invita a una amiga» on the app's usual ground

Targets: every board of `C16` and `16T`, phone and tablet, drawn by follow-up 356. None is new.

**The owner approved it on 2026-12-24**, after 356: the screens drawn that day keep the ground of the rest of the app. `docs/design/redesign/kit/invita-dos-amigas.cjs` draws the boards again, with no canvas. No text changes.

- The ground has its two blobs and its branch, in their usual colours. It stays still and the rest scrolls over it. «Tus invitadas» has both blobs and no branch, like the other inner screens.
- The pink circle is whole, behind both friends, and no longer reaches the screen's top edge. Its size is 0.2998 of the width of both friends together, and it starts 0.0377 of that width above them. Same gradient.
- On a tablet held sideways the friends and all under them go down 12 pt. Nothing else moves.

|                           | 390 × 844    | 375 × 667     | 360 × 800   | 320 × 568     | Tablet on its side | Tablet upright |
| ------------------------- | ------------ | ------------- | ----------- | ------------- | ------------------ | -------------- |
| Friends, top              | 124          | 58            | 86          | 58            | 52                 | 110            |
| Circle, size and top      | 222, 96      | 171, 37       | 205, 60     | 146, 40       | 306, 14            | 355, 65        |
| Branch, width, top, right | 112, 30, -20 | 95.2, 14, -16 | 84, 20, -14 | 78.4, 14, -14 | 145.6, 39, -26     | 145.6, 39, -26 |

In large type at 390 the circle is 163, at 84.
