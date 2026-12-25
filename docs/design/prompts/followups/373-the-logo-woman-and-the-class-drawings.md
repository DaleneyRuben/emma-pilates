# Follow-up 373: the woman of the logo and the class drawings

Decided by the owner on 2026-12-25 (style B). It replaces the drawings of [356](./356-invitations-left-this-month.md) to [361](./361-client-app-as-approved-for-1-7-0.md), and the ones of every empty state.

Targets: every board of `client/phone`, `client/tablet`, `staff/phone`, `staff/tablet` and `web` that shows one of them, 620 in all.

## The drawings

They are finished files. Nobody redraws, recolours or crops a woman; the 2x copies are in `design/system/ill`.

| Drawing | Screens |
|---|---|
| `inicio` | Inicio without a plan, payment in review or rejected, receipt missing, plan about to start, «Muy pronto» |
| `elige-tu-plan` | Elige tu plan |
| `invita-a-una-amiga` | Invita a una amiga, Tus invitadas with nobody |
| `clase-de-invitada`, `plan-vencido` | Inicio with a guest class, Mi plan ended; both inside an arch |
| `pago-confirmado` | Pago confirmado |
| `pago-en-revision`, `pago-en-revision-tableta` | Pago en revisión. A 320 wide phone takes the tablet's file at 0.68: the phone's ends before the right edge there |
| `vacia-general`, `vacia-historial` | Every empty state, 240 × 168 with no disc |
| `clase-*` | The ten class drawings, in a 48 disc `#F8F0EB` with no border. Reformer is the machine alone |

## What changes around them

- Those screens lose the corner branch, the circle and the drawn confetti: each drawing has its own leaves. Empty states keep the branch where they had it.
- Elige tu plan: the plans stand on a sheet `#FFFDFA`. Plain plans alternate `#FFFDFA` and `#F8F0EB`. A plan with a badge goes from `#DABDB8` to `#EAD5D0`, a second one from `#DCCEC1` to `#EDE5DB`; words in `#4A4A4A`, the badge in white on `#93615D`.
- The web tells the ten classes apart as the apps do. Before, it only knew Mat from the rest.

## What stays untouched

The pink cards, Perfil, the logo, the sample photos, the promotion pictures and every word. Lines and text follow [370](./370-soft-lines-only-between-rows.md) and [371](./371-two-fonts-eight-sizes.md).

## How it was applied

By script, from the approved sheets. A second pass finds no board with a replaced drawing. `dibujos-de-clase.cjs`, `elige-tu-plan-capas.cjs`, `inicio-y-pago.cjs` and `invita-dos-amigas.cjs` drew the earlier version from files that are gone, so they are history and no longer run.
