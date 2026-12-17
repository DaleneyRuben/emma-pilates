# Follow-up 337g: blocked class detail, two options without repetition

Written 2026-12-17 for the same canvas as 337–337f.

The owner found the blocked states of the class detail «muy repetitivo»: the same idea is said two or three times in a row. For example, C04k2 has the red notice «Podrás reservar a partir del lun 7 dic.» and then the off button «Tu plan empieza el lun 7 dic». C04e has the off «Pago en revisión» and then «Ver estado del pago».

Draw two options on three boards, **phone only**, as **new extra boards** next to the originals. Leave the originals unchanged. Rules for both options:

- The reason is said once.
- There is at most one action.
- A transient error that a retry fixes stays exactly as it is today, for example the red line «No pudimos iniciar un nuevo pago. Inténtalo de nuevo.» on C04f3, and C04k.
- Use only existing patterns. Copy every style from the board named.
- Every new board's title starts with the option, e.g. «Opción A · C04e · pago en revisión».

## Option A: one line with the reason, then the next step as the only button

No off button. The reason is one short line in the action footer. Draw it as the **neutral** notice: the C04k `aviso` shape with the ink colour #93615D instead of the error red, and the same info icon. Red stays for errors only. If there is a next step, it follows as the **outlined** button from C04g. If there is none, only the line remains.

| New board | Line | Button |
|---|---|---|
| `C04e-opcion-a-pago-en-revision` | «Tu pago está en revisión. Podrás reservar cuando lo confirmemos.» | outlined «Ver mi pago» |
| `C04f3-opcion-a-pago-rechazado-error` | «No pudimos confirmar tu pago.» | outlined «Subir otro comprobante», then the red error line under it as today |
| `C04k2-opcion-a-plan-aun-no-empieza` | «Podrás reservar a partir del lun 7 dic.» | none |

## Option B: only the off button with the reason, then one action

No notice. The reason is the label of the off button, drawn as on C04d. If there is a next step, it follows as the outlined button, and its label does not repeat the reason's words.

| New board | Off button | Outlined button |
|---|---|---|
| `C04e-opcion-b-pago-en-revision` | «Pago en revisión» | «Ver detalle» |
| `C04f3-opcion-b-pago-rechazado-error` | «Pago no confirmado» | «Subir otro comprobante», then the red error line under it as today |
| `C04k2-opcion-b-plan-aun-no-empieza` | «Tu plan empieza el lun 7 dic» | none |

Place the six boards in a new row below the C04k row on the canvas, A above B, each under its original. Add them to `client/phone/canvas.json` and update the count in `design/README.md`.
