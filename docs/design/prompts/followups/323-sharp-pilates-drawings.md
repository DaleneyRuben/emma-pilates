# Follow-up — The pilates drawings, re-exported sharp from the originals

Targets:

- In `design/system/ill/`: `cobra`, `cobra_t`, `cobra_w`, `reformer`, `reformer_t`, `reformer_w`, `side`, `side_t`, `side_w`, `plank`, `plank_t`, `plank_w`, `hojas` and `rama`.
- The copies of those files in `design/web/ill/`, `design/client/phone/ill/`, `design/client/tablet/ill/`, `design/staff/phone/ill/` and `design/staff/tablet/ill/`.
- The app's copies in `packages/mobile-core/assets/ill/`.
- No board changes.

Written on 2026-12-04. The owner said the drawings looked blurry everywhere and sent the originals. There is no original for `plank`, and the owner said to improve the one we have.

## Why

Every drawing was a crop of a small export, enlarged to its file size, so the strokes came out soft. For example, `side.png` is about the top half of the side-stretch drawing, enlarged to 560 px. The originals are 2 to 5 times larger.

## The change

1. The originals are kept with the design sources in `docs/design/redesign/ilustraciones-originales/`, so the next export starts from them. They are sources, not generated output, so they are not under `design/`:
   - `reformer-original.svg` (the owner's `8.svg`)
   - `side-original.svg` (`12.svg`, the side stretch with the full reformer)
   - `hojas-original.svg` (`1.svg`)
   - `rama-original.svg` (`6.svg`)
   - `cobra-original.svg` (`2.svg`), a true vector. The same file is already exported as `design/system/ilustraciones-originales/mockup-1-3.svg`.
   - The other four are Canva exports: each holds an RGB image and a greyscale mask, with no vector paths. Together they give the drawing and its transparency, at 3020 × 1056, 2388 × 1658, 1888 × 1536 and 1261 × 2304 px.
2. Each file listed under Targets is redrawn from its original, with no other change:
   - The same crop and framing. The window was found by a scale-and-offset search of today's file inside the original, not by eye. The windows are below.
   - The same colour: the figures in `#93615D`, the `_w` files in `#FFFBFB`, and `hojas` and `rama` in today's colours.
   - The same stroke weight. The `_t` thumbnails keep their heavier stroke, grown from the original's line.
   - The same pixel size and aspect, except `rama`. Each size is already at least 3× the largest size the apps show the file at.
   - `rama` doubles to 720 × 1284 px, with the same aspect, because the tablet ground shows it at 146 pt.
3. `plank` (the Cadillac figure) has no original, so today's `plank.png` is traced into a vector:
   - The tool is potrace, run on a copy upscaled 4× and thresholded at 0.45, with turdsize 6, alphamax 1.0 and opttolerance 0.2.
   - The vector is redrawn at today's 640 × 597 px, in today's colour and stroke weight.
   - The traced vector is kept beside the originals as `docs/design/redesign/ilustraciones-originales/plank-trazado.svg`.
   - `plank_w` is the same drawing in `#FFFBFB`.
   - `plank_t` is the vector grown to today's heavier stroke, at 320 × 298 px.
   - The traced lines overlap today's at 0.96 (intersection over union), and the springs, hands and fingers survive.
4. `hojas_acuarela`, `rama2` and `rama3` stay as they are.

## The windows in the originals

The crop of each file, in the original's pixels (left, top, right, bottom). The cobra's are in its SVG drawn 3240 px wide.

| File | Window | Match |
| --- | --- | --- |
| `cobra` | −29, −29, 3269, 1638 (the whole drawing with a margin) | 0.989 |
| `reformer` | 18, 21, 2269, 794 | 0.993 |
| `side` | 94, 88, 1797, 1253 | 0.997 |
| `hojas` | 82, 99, 1423, 1161 | 0.997 |
| `rama` | 43, 69, 958, 1701 | 0.995 |

The `_t` and `_w` files use their figure's window.

## Unchanged

Every board, and every layout, size and position of a drawing on them. The apps' sizes (`illustrationAspect`, the thumbnails) are also unchanged.
