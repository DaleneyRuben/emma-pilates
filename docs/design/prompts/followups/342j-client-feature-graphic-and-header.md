# Follow-up 342j: client feature graphic and Apple header in the 342i style

Written 2026-12-18. The owner approved [342i](./342i-store-screenshots-polish.md) as the final store set. The client app's other two store graphics should ship with it, so they get the same language. This is the client app only; the staff graphics stay as they are.

| Graphic | Size | Current file |
| --- | --- | --- |
| Google Play feature graphic | 1024 × 500 | `docs/store/graphics/play/client/feature-graphic.png` |
| App Store header | 3840 × 1646 (drawn at 1920 × 823) | `docs/store/graphics/apple/header/client/header.png` |

The current files show the logo on the old Rosa Emma circles. Both new options use the 342i language:

- Marfil `#FAF7F2` ground.
- The original colour logo.
- Oranienbaum type in Plomo cálido `#4A4A4A`.
- A Palo de rosa `#B68382` rule.
- At most one soft Arena or Rosa empolvado circle, which never touches the type.
- The reformer arches render (Brand Book p. 14), warm, with no colour laid over it.

## O1 · Split

- **Left:** the logo, the single line «Tu espacio de calma en La Paz» in two lines, and the rule, centred in the left part.
- **Right:** the arches render inside a large circle that bleeds off the top, right and bottom.
- **Corner:** one Arena circle in the bottom left corner, clear of the type.

## O2 · The studio leads

- **Right:** the arches render covers the right part full-bleed (about 65 % on Play, 55 % on Apple). Its left edge fades into Marfil through a transparency mask, so no Marfil or white is laid over the photo. The fade stays in a narrow band and the rest of the render keeps its full colour.
- **Left:** the logo alone sits on plain Marfil, with no headline, clear of the fade.
- **Corner:** one Rosa empolvado circle in the top left corner.

## Rules checked

- **Play:** the logo and text sit inside the central safe area, at least about 70 px from every edge. There are no prices and no small text, and both options stay legible when the graphic is shown 360 px wide.
- **Apple:** the logo block sits in the middle third of the height. It is pulled in toward the centre, so a centred crop that keeps the middle half of the width still keeps the logo whole, and in O1 the line too.

Checked at full size and at 360 px. The four boards are on the 342c–342j canvas, on top. Nothing under `design/` or `docs/store/` changes until the owner picks an option and the export is asked for.
