# Follow-up — Tablet twins for the usability batch, and the phone boards brought up to date

Targets:

- `design/client/tablet/`: twenty new boards (table below) and fifteen updated: `02T Inicio (Tablet Android)`, `02T Inicio (Tablet)`, `02Tn-inicio-sin-proxima-clase`, `02Tp-inicio-con-promociones-android`, `02Tp2-inicio-con-promociones-ipad-horizontal`, `03T Reservar (Tablet)`, `03T Reservar Horizontal (Tablet)`, `03Tc-reservar-dia-vacio`, `04T Detalle de Sesión (Tablet)`, `05T Mis Reservas (Tablet)`, `05Tc-cancelar-reserva`, `07Te-historial-vacio`, `09T Detalle del Plan (Tablet)`, `08T Elegir Plan (Tablet)`, `08Tr-elige-tu-plan-renovar`, with their `canvas.json` entries.
- `design/client/phone/`: 113 boards updated in place, and twelve retired: `C02m-inicio-semana-usada`, `C03f-reservar-aviso-semanal`, `C03f2-reservar-aviso-semana-usada`, `C03f3-reservar-aviso-esa-semana-una-clase`, `C03f4-reservar-aviso-esa-semana-usada`, `C04p3-detalle-reservada-sin-cancelacion-gratis`, `C04p6-detalle-reservada-ya-no-se-puede-cancelar`, `C04r-detalle-clases-de-la-semana-usadas`, `C04s-detalle-cancelacion-gratis-vencida`, `C04v-detalle-solo-clases-extra`, `C04w-detalle-semana-agotada-con-clase-extra`, `C04x-detalle-queda-una-clase-esta-semana`, with their `canvas.json` entries.

Written on 2026-12-05. Owner rule of 2026-12-05: a UI change updates the phone and the tablet boards together, and a screen changed in code is not done until both match it. Follow-up [332](./332-app-usability-improvements.md) drew the client usability batch on the phone only. The owner approved the canvas «Mejoras de uso · tablet + teléfono al día» (version 1796501749-8ac0) on 2026-12-05 (PR 442). The domain is still [booking ADR-0016](../../../../booking/docs/adr/0016-no-weekly-cap-and-late-cancellation-deducts.md).

## The change

The approved boards are copied unchanged under the repository's names. The new tablet boards are the twins of the 332 phone boards, plus the Elige tu plan states in the tabs layout:

| New board | Title in `canvas.json` |
|---|---|
| `02To-inicio-plan-semana` | 02To · Inicio · subtítulo: asistió esta semana |
| `02To2-inicio-sin-clases-semana` | 02To2 · Inicio · subtítulo: 0 clases esta semana |
| `02To3-inicio-bienvenida` | 02To3 · Inicio · subtítulo: aún no reservó (sin clases reservadas, plan completo) |
| `02To4-inicio-primera-clase` | 02To4 · Inicio · subtítulo: primera clase reservada (es la del lunes) |
| `02Tq-inicio-plan-por-terminar` | 02Tq · Inicio · faltan 5 días o menos: el título avisa |
| `03Tr-reservar-sin-limite` | 03Tr · Reservar · sin «te quedan N clases esa semana» |
| `04Tz-detalle-reservada-sin-gratis` | 04Tz · Detalle de clase: sin «gratis», qué pasa antes y después |
| `04Tz2-detalle-cancelacion-tardia` | 04Tz2 · Cancelar tarde: se permite y avisa que se descuenta |
| `04Tz3-detalle-primera-reserva` | 04Tz3 · Momento justo: al reservar la primera clase |
| `08Tc-elige-tu-plan-estilo-a` | 08Tc · Elige tu plan · clienta nueva: abre en Mensual, estilo A |
| `08Tc2-elige-tu-plan-trimestral` | 08Tc2 · Elige tu plan · al renovar abre en su duración (Trimestral) |
| `08Tb-elige-tu-plan-pocos-lugares` | 08Tb · Elige tu plan · pocos lugares con descuento |
| `08Tb2-elige-tu-plan-queda-un-lugar` | 08Tb2 · Elige tu plan · queda un solo lugar con descuento |
| `08Tr2-elige-tu-plan-renovar-sin-descuento` | 08Tr2 · Elige tu plan · renovar sin descuento |
| `12Tu-mi-plan-recomendacion` | 12Tu · Mi plan · la recomendación semanal en Detalles |
| `18Tu-perfil-el-estudio` | 18Tu · Perfil › Ayuda: «El estudio» como primera fila |
| `27T-bienvenida` | 27T · Bienvenida: una sola pantalla, la primera vez que entra |
| `28T-como-funciona-el-estudio` | 28T · Perfil › Cómo funciona el estudio: todas las reglas juntas |
| `29T-el-estudio-una-sucursal` | 29T · Perfil › El estudio: con una sucursal se ve como una |
| `29Tb-el-estudio-varias-sucursales` | 29Tb · Más adelante: con dos o más sucursales, una tarjeta por sucursal |

They go in a new block at the foot of `design/client/tablet/canvas.json`, titled «Mejoras de uso · tableros nuevos (seguimiento 334)».

## What the updated boards correct

- No board mentions a weekly class limit, extra classes or a «gratis» cancellation. A booked class reads «Cancela y vuelve a tu plan hasta …», with the date and time on one line, and the booked footer «Si cancelas hasta…».
- Elige tu plan and «renovar» use the approved tabs layout on phone and tablet (`C08`, `C08b`, `C08b2`, `C08r`, `C08r2`, `08T`, `08Tr`). A card reads «Válido N días · recomendado …». Renewing goes back to «Mi plan».
- Detalle del plan shows «Recomendado: N clases por semana» when the Plan has a recommendation (`C09`, `09T`).
- Inicio's plan card: «¡Bienvenida! Reserva tu primera clase» only before the first booking, with the ring full; «¡Tu primera clase es el lunes! ✨» names the real next class day; the ending title is «Tu plan termina en N días» (`C02e`); a frozen plan says «Te quedan N clases» (`C02g`). The subtitle's count agrees with the ring.
- El estudio and Cómo funciona el estudio open from Perfil, so the Perfil tab is the selected one (`C28`, `C29`, `C29b`, `28T`, `29T`, `29Tb`).

## Retired

The twelve retired phone boards drew the weekly limit, extra classes or the free-cancellation deadline, which no longer exist (ADR-0016). They leave the folder and `canvas.json`.

## Untouched

Every other board, the support files, the illustrations and the staff and web folders. The wording for guests and Clients without a Plan («Cancela y vuelve a tu plan hasta» on their boards too) stays as it is, pending an owner decision. `29Tb` keeps its «[OTRA SUCURSAL]» placeholder.
