# Follow-up — The admin web boards of the usability batch (design only)

Targets:

- `design/web/`: new `RW-ajustes-planes-recomendacion`, `RW-ajustes-plan-editar-recomendacion`, `RW-ajustes-plan-etiqueta-repetida`, `RW-ajustes-sucursal-editar-contacto`, `RW-ajustes-sucursal-dos-numeros` and `RW-ajustes-reglas-sin-tope`, with their `canvas.json` entries.

Written on 2026-12-05. The owner approved the whole proposal canvas «Propuesta · mejoras de uso de la app» on 2026-12-05 (PR 442), the six web boards W1–W6 included. [Follow-up 332](./332-app-usability-improvements.md) exported its client boards; this follow-up exports the web boards. The domain is in [booking ADR-0016](../../../../booking/docs/adr/0016-no-weekly-cap-and-late-cancellation-deducts.md).

## The change

The six approved boards are added unchanged, under the repository's names, in a new section «Mejoras de uso · Planes, Sucursales y Reglas» at the foot of `design/web/canvas.json`:

| Approved board | New board | Title in `canvas.json` |
|---|---|---|
| `W1-web-planes-lista` | `RW-ajustes-planes-recomendacion` | Ajustes · Planes · columna «Recomendado» y la etiqueta junto al nombre · laptop |
| `W2-web-plan-editar` | `RW-ajustes-plan-editar-recomendacion` | Ajustes · Editar plan · recomendación por semana y etiqueta · laptop |
| `W3-web-plan-etiqueta-repetida` | `RW-ajustes-plan-etiqueta-repetida` | Ajustes · Editar plan · aviso suave si ya hay otra etiqueta en esa duración · laptop |
| `W4-web-sucursal-editar` | `RW-ajustes-sucursal-editar-contacto` | Ajustes · Editar sucursal · link de Maps y números de WhatsApp · laptop |
| `W5-web-sucursal-dos-numeros` | `RW-ajustes-sucursal-dos-numeros` | Ajustes · Editar sucursal · más de un número, cada uno con su etiqueta · laptop |
| `W6-web-reglas-fijas` | `RW-ajustes-reglas-sin-tope` | Ajustes · Reglas del estudio · sin límite semanal y cancelación tardía · laptop |

## What the boards say

- Planes shows a «Recomendado» column and the plan's badge beside its name. Editing a plan sets «Clases recomendadas por semana» (1 to 7, or none) and an optional badge of at most 20 characters; a second badge in the same duration shows a soft hint and still saves.
- Editing a branch sets its Google Maps link and one or more WhatsApp numbers, each with an optional label.
- Reglas del estudio no longer offers a weekly limit and says a late cancellation is allowed and deducts the class.

## Unchanged

Every existing board, including the current Planes, Sucursales and Reglas boards; where they differ, the new boards govern.

## Notes for the apps

- Design only. The admin web is not changed in PR 442: until these boards are built, the owner's details are set with [the SQL runbook](../../../runbooks/plan-and-branch-details.md), and the current «Tope semanal» field sets the recommendation.
- The phone twins (`…-cel`) of these six boards are not drawn yet.
