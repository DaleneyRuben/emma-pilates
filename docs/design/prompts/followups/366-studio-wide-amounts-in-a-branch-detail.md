# Follow-up 366: studio-wide amounts in the accountant's detail of one branch

Decided on 2026-12-24, after follow-up 365. With one branch chosen, «Ver detalle para mi contador» lists amounts of the whole studio under the branch's own, and nothing said so.

## What changes

`RW-informes-dinero-sucursal-detalle` and its `-cel`. Three notes gain, at the end, the sentence that «Planes ya pagados» already uses:

- **Caja:** «Pagos confirmados en noviembre. Todo el estudio, no solo Achumani: no se separa por sucursal.»
- **Devengado:** «Días de plan ya pasados en el mes, más evaluaciones. Todo el estudio, no solo Achumani: no se separa por sucursal.»
- **Diferido:** «Días de plan cobrados que todavía faltan. Todo el estudio, no solo Achumani: no se separa por sucursal.» In a past month, «faltaban».

## What stays untouched

The rows «Entró», «Planes vendidos» and «Evaluaciones», the detail with every branch, and every other board.
