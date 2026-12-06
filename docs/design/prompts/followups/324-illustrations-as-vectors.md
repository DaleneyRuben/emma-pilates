# Follow-up — The side stretch, rama and hojas as vectors

Targets:

- In `design/system/ill/`: `side`, `side_t`, `side_w`, `rama` and `hojas`.
- The copies of those files in `design/web/ill/`, `design/client/phone/ill/`, `design/client/tablet/ill/`, `design/staff/phone/ill/` and `design/staff/tablet/ill/`.
- The app's copies in `packages/mobile-core/assets/ill/`.
- No board's markup changes.

Written on 2026-12-04. The owner approved turning these drawings into crisp vectors. From here on, read this instead of [323](./323-sharp-pilates-drawings.md) for `side`, `side_t`, `side_w`, `rama` and `hojas`. 323 still holds for `cobra`, `reformer` and `plank`, with their `_t` and `_w`.

## Why

A zoomed-in pencil drawing stays soft at any resolution. The owner chose to show the whole side drawing (the figure and the full reformer) instead of a crop of it, and to draw all three decorations as clean single lines.

## The sources

They are kept in `docs/design/redesign/ilustraciones-originales/vector/`:

- `side-completo-grueso.svg`: the owner's trace of the whole side drawing, in `#93615D`, at the stroke weight the owner picked.
- `side-limpio.svg`: that trace cleaned, and the source of the side files:
  - 24 stray spurs off the lines are pruned, at the face, the ear, the hand, the hip and the knee. The fingers and the ear are kept.
  - The jagged edges are smoothed, at the same stroke weight.
  - It is re-traced with the owner's settings (potrace `-t 60 -a 1.3 -O 0.6`), with its viewBox tight to the drawing.
- `rama.svg`: the owner's centreline trace of the branch, in `#CDA697`.
- `hojas.svg`: the leaves traced the same way from `hojas-original.svg`, in Rosa 200 `#E7CCBF`. That tone is the nearest to today's leaves. The method: the original at 2×, blurred, thresholded, skeletonised, dilated by a disk of 12, then potrace `-t 60 -a 1.3 -O 0.6`. Its viewBox starts at (182, 239) of that 2× drawing.

## The files

1. `side_w.png` is the whole drawing in `#FFFBFB`, tight to it, at 600 × 417 px. The cards that show it size it by that aspect.
2. `side.png` is the whole drawing in `#93615D` at the same size. It sits on a 708 × 608 px canvas, so the empty states' disc framing is carried in the file:
   - The boards and the apps draw it centred and a little wider than its disc (150 in 148, 108 in 104, 116 in 112, 152 in 148).
   - At those widths the whole figure is inside the disc, with a margin of about 5.5 % of the disc.
   - The figure's smallest enclosing circle sits at the disc's centre, which puts the drawing a little above the middle, because the reformer's legs are its widest part.
   - No board's markup changes.
3. `side_t.png` is padded the same way, at 363 × 330 px. Drawn 46 wide in the class thumbnail's 48 pt disc, the whole figure fits. Its stroke is grown so it reads as heavy on screen as the cobra thumbnail's.
4. `rama.png` (720 × 1284) and `hojas.png` (460 × 364) are drawn from their vectors in 323's crop windows, so their place and size on the ground and the plan card do not change.
5. The 96 pt avatar placeholders that show the side drawing at 128 or 90 wide (`C22*`, `E-F01*`) now show the whole figure smaller, and their disc crops its widest corners a little. They are decoration only.

## Unchanged

`cobra`, `reformer` and `plank` with their `_t` and `_w`, as 323 left them. Every board's layout, and the position and size of each drawing on them.
