# Follow-up — No weekly limit, a late cancel deducts, the studio's rules and address, and a first-time welcome

Targets:

- `design/client/phone/`: new `C27-bienvenida`, `C28-como-funciona-el-estudio`, `C29-el-estudio-una-sucursal`, `C29b-el-estudio-varias-sucursales`, `C18u-perfil-el-estudio`, `C02o-inicio-plan-semana`, `C02o2-inicio-sin-clases-semana`, `C02o3-inicio-bienvenida`, `C02o4-inicio-primera-clase`, `C02q-inicio-plan-por-terminar`, `C08c-elige-tu-plan-estilo-a`, `C08c2-elige-tu-plan-trimestral`, `C04z-detalle-reservada-sin-gratis`, `C04z2-detalle-cancelacion-tardia`, `C04z3-detalle-primera-reserva`, `C12u-mi-plan-recomendacion` and `C03r-reservar-sin-limite`, with their `canvas.json` entries.

Written on 2026-12-05. The owner approved the proposal canvas «Propuesta · mejoras de uso de la app» and the rules behind it on 2026-12-05 (PR 442). The domain is in [booking ADR-0016](../../../../booking/docs/adr/0016-no-weekly-cap-and-late-cancellation-deducts.md) and the **Plan** and **Recommended weekly classes** entries of `booking/CONTEXT.md`.

## The change

The seventeen approved boards are added unchanged, under the repository's names:

| Approved board | New board | Title in `canvas.json` |
|---|---|---|
| `M0-bienvenida` | `C27-bienvenida` | C27 · Bienvenida · una sola pantalla, la primera vez que entra |
| `M1-como-funciona-el-estudio` | `C28-como-funciona-el-estudio` | C28 · Cómo funciona el estudio · todas las reglas juntas |
| `M2-el-estudio-una-sucursal` | `C29-el-estudio-una-sucursal` | C29 · El estudio · con una sucursal se ve como una |
| `M3-el-estudio-varias-sucursales` | `C29b-el-estudio-varias-sucursales` | C29b · El estudio · dos o más sucursales, una tarjeta por sucursal |
| `M4-perfil-el-estudio` | `C18u-perfil-el-estudio` | C18u · Perfil · «El estudio» como primera fila de Ayuda |
| `M5-inicio-plan-semana` | `C02o-inicio-plan-semana` | C02o · Inicio · el plan por su nombre, «¡Llevas 2 clases esta semana! 💪» |
| `M5b-inicio-sin-clases-semana` | `C02o2-inicio-sin-clases-semana` | C02o2 · Inicio · 0 clases esta semana, «Te quedan 35 clases» |
| `M5c-inicio-bienvenida` | `C02o3-inicio-bienvenida` | C02o3 · Inicio · aún no reservó, «¡Bienvenida! Reserva tu primera clase» |
| `M5d-inicio-primera-clase` | `C02o4-inicio-primera-clase` | C02o4 · Inicio · primera clase reservada, «¡Tu primera clase es el jueves! ✨» |
| `M7-inicio-plan-por-terminar` | `C02q-inicio-plan-por-terminar` | C02q · Inicio · faltan 5 días o menos, «Tu plan termina en 3 días» |
| `M8-elige-tu-plan-estilo-a` | `C08c-elige-tu-plan-estilo-a` | C08c · Elige tu plan · clienta nueva, abre en Mensual, estilo A |
| `M11-elige-tu-plan-trimestral` | `C08c2-elige-tu-plan-trimestral` | C08c2 · Elige tu plan · al renovar abre en su duración (Trimestral) |
| `M12-detalle-reservada-sin-gratis` | `C04z-detalle-reservada-sin-gratis` | C04z · Detalle · reservada, sin «gratis»: vuelve a tu plan o se descuenta |
| `M13-hoja-cancelacion-tardia` | `C04z2-detalle-cancelacion-tardia` | C04z2 · Detalle · cancelar tarde, se permite y se descuenta |
| `M14-primera-reserva` | `C04z3-detalle-primera-reserva` | C04z3 · Detalle · primera reserva, «Tu primera clase» |
| `M16-mi-plan-recomendacion` | `C12u-mi-plan-recomendacion` | C12u · Mi plan · «Recomendado: 4 clases por semana» en Detalles |
| `M17-reservar-sin-limite` | `C03r-reservar-sin-limite` | C03r · Reservar · sin límite semanal |

Each new board goes in a new row at the foot of `design/client/phone/canvas.json`, in the order of the table. `C27`, `C28` and `C29` are new screen numbers: the welcome, the studio's rules and the studio.

## What the boards say

- There is no weekly class limit. Reservar no longer says «te quedan N clases esa semana» (C03r). A Plan may carry a recommendation the apps show as advice: «Recomendado: N clases por semana» in Mi plan's Detalles (C12u) and «recomendado: N por semana» on its card in Elige tu plan (C08c2). Nothing enforces it.
- Cancelling up to 2 h 30 before the class returns it to the plan. A later cancel is allowed and deducts the class; the spot goes to the waitlist (C04z, C04z2). The apps never call a cancellation «gratis». The late-cancel sheet's confirm reads «Cancelar y descontar la clase».
- «Cómo funciona el estudio» gathers every rule on one screen: bookings, the plan, the studio, and the rest (C28). Bienvenida, El estudio and «Tu primera clase» link to it.
- «El estudio» shows the branch's address, «Cómo llegar», WhatsApp, a first-class guide and the link to the rules (C29). With one branch it renders as one; with two or more, one card per branch (C29b). Perfil › Ayuda opens it from its first row, «El estudio · Cómo llegar, WhatsApp y reglas» (C18u).
- Inicio's plan card is titled with the plan's name, or «Tu plan termina en N días» when 5 days or fewer are left (C02q). It always carries a subtitle: «¡Bienvenida! Reserva tu primera clase» before her first booking (C02o3), her first class's day once it is booked (C02o4), «¡Llevas N clases esta semana! 💪» when she has attended this week (C02o, C02q), otherwise «Te quedan N clases» (C02o2).
- Elige tu plan anchors a «Clase suelta» line above Mensual, Bimestral and Trimestral tabs. Each card shows the price per class and an optional badge in style A («Ideal para empezar», «Mejor precio»). A new client opens on Mensual (C08c); a renewal opens on her plan's duration (C08c2).
- A one-time welcome screen the first time she enters, with three things for her first class and «Empezar» (C27). When she books her first class, the class detail adds a «Tu primera clase» card (C04z3).

## Unchanged

Every existing board. The older boards these states grow from (`C02`, `C03`, `C04`, `C04p`, `C08`, `C12`, `C18`) keep their current content, including any weekly-limit or «gratis» copy; where they differ, the new boards govern.

## Notes for the apps

- The new boards keep the proposal's links between themselves (`M1-como-funciona-el-estudio`, `M2-el-estudio-una-sucursal`, `M4-perfil-el-estudio`). Read them as `C28`, `C29` and `C18u`.
- The «[OTRA SUCURSAL]» and «[DIRECCIÓN]» card in `C29b` is a placeholder for a second branch, not copy.
- Tablet boards for these states are not part of this follow-up.
