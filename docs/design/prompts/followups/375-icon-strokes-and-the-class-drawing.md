# Follow-up 375: icon strokes, the class drawing and «¿Solo quieres probar?»

After [374](./374-white-second-plan-and-fixes-seen-on-devices.md), from the same comparison of the apps with their boards (2026-12-25). No board changes: the apps now follow them.

- **Tab bar.** The Client app takes the boards' four icons, with the door in the house of Inicio, at 22 points. In both apps every tab icon has a stroke of 1.7, open or closed. It was 1.3 in the Client app and 1.5 or 1.6 in the Staff app.
- **Row arrows.** 1.7, as on the boards. Many rows drew them at 1.5. Some Staff boards draw a few at 1.8: «Avisar a administración» keeps it; the links of `E-C14`, `E-D31` and `E-K02`, such as «Cambiar monto», use the common 1.7.
- **The class drawing on a rose card** (`C04`, `04T`, `03T`, `C05`, `05T`). The boards place `side.png` at 150 points, 12 past the card, but that file has empty edges. The apps' files have none, so the same numbers drew it larger and cut its right end. `side_w` is now 127 × 88 points, whole, at the card's right end, and fades towards the text as on the board. In the panel of an upright tablet it is 110 × 77. The other class drawings fit the same box. The drawings themselves are the same.
- **Text weight.** Nothing to change. The apps and the boards use the same weights; Chrome on a Mac thickens the letters when it draws a board. With `-webkit-font-smoothing: antialiased` a board looks like the app.
- **«¿Solo quieres probar?»** needs an active Plan of one class. It is the last layer of `C08n4` and `08Tn`, and a tap opens that Plan.
