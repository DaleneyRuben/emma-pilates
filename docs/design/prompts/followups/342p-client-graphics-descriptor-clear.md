# Follow-up 342p: «PILATES STUDIO» clear of the «E» and the figure's bun

Written 2026-12-18. On [342o](./342o-client-graphics-descriptor-in-place.md) the owner liked the weight of «PILATES STUDIO», but the line overlapped «Emma»: the «P» sat on the upper swash of the «E».

**What stays.** Same weight: Fira Sans Medium, solid Marfil. «Emma» and the figure keep the 342m size and place on both graphics:

| Graphic | Size |
| --- | --- |
| Google Play feature graphic | 1024 × 500 |
| App Store header | 3840 × 1646, drawn at 1920 × 823 |

**Measured free space.** In the 1312 × 565 logo:

- The «E» swash ends at x 350 (above y 90), and the «E» stroke at x 284 (below y 135).
- The figure's bun starts at x 958 (y 95–135).
- Keeping a margin of one «E» stroke (25 px) on each side leaves x 375–933.

**Change.** The line is now 1.6 × the built-in cap height (342o: 1.8 ×) with 0.22 em tracking (342o: 0.28 em). That makes it about 535 px wide on the logo, centred at x 654, y 120.

**Check.** A probe render with the line in red measured the shortest distance from its ink to any logo ink. On the 3840 header it is 24 px, against an «E» stroke of about 17 px. The closest point is «mma» below the line; the «E» curl and the bun are further away.

**Play.** Play is the same close-up of the Apple header, so the line has the same relative size.

**Mock-ups.** The App Store and Google Play page mock-ups are updated. A 2 × logo inset sheet compares 342o and 342p.

The boards are on top of the 342c–342p canvas, with 342o below. Nothing under `design/` or `docs/store/` changes until the export is asked for.
