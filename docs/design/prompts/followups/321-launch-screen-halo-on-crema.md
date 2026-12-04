# Follow-up — The launch screen: a rosa halo on crema

Targets: the native launch splash of both apps (`apps/client-mobile` and `apps/staff-mobile` `app.json` and `assets/splash-logo.png`), which no board draws. No board changes.

Written on 2026-12-04. The owner approved option E2 on the proposal canvas «Propuesta · pantalla de carga» (`E2-halo-rosa-sobre-crema`; options A, B, C, D1, D2 and E1 were not chosen). From here on, read this instead of [287](./287-breathing-halo-stronger-and-splash.md) §3. 287 §1, §2 and §4 (the breathing halo on the loading boards, and its motion) are unchanged.

## Why

On the owner's tablet the launch screen showed a grey or white ground, and on the phones a white glow sat on a rosa square. The splash should read as the studio's crema with a soft rosa light behind the logo.

## Before and after

| | Before (287 §3) | After (E2) |
| --- | --- | --- |
| Background | Rosa 100 `#F9E7DF` | Crema `#FEF6F2` |
| Halo | White `#FFFBFB`, solid to 52 % of the radius, gone at 70 %, baked on a rosa square | Rosa 100 `#F9E7DF`, solid to 55 % of the radius, fading into the crema at the edge, with no hard circle edge |
| Logo | 80 % of the image's width | 60 % of the halo's diameter |
| Image | 900 × 900 px, transparent | 900 × 900 px, opaque, its edges exactly crema `#FEF6F2` |

## The launch splash

- Background: crema `#FEF6F2`, on iOS, Android before 12, and Android 12 and later. Android 12 and later show no icon background circle.
- Image: the rosa halo with the logo centred on it, baked onto the crema into one opaque `splash-logo.png` whose edges are exactly `#FEF6F2`, so it meets the background with no seam. Drawn at full opacity and still.
- Why opaque, not transparent: the build's image resizer (Expo's prebuild) multiplies the colour of every semi-transparent pixel by its alpha, so a transparent halo's fade came out as a grey ring on the devices. An opaque image on the background's own colour looks the same as E2 and has no semi-transparent pixel to grey.
- iOS: 300 pt wide. Android: 192 dp. On Android 12 and later the system masks the splash icon to a 192 dp circle; the halo fades into the crema before that circle, so the mask clips only crema on crema.
- The fade into the first screen (106) and its Reduce Motion rule are unchanged.
