# Follow-up 337k: blocked screens drop the form that cannot be sent

Written 2026-12-17 for the same canvas. The owner answered «sí, ocultar el formulario». A blocked screen keeps only its summary and its reason line.

- **`C12j`, `C12j2`, `C12j3`, `12Tj`, `12Tj2`, `12Tj3`:**
  - Remove the «Motivo» field and the bookings note («Tus reservas de esos días…»).
  - Remove any date fields if present.
  - Keep: the header, the plan summary card, and the one neutral line.
  - The screen ends after the line, the same way the C04 blocked boards end after their footer.
- **`E-P02a`, `E-P02aT`:**
  - Remove the «Cómo paga» form (Efectivo / QR and anything inside it).
  - Keep: the header, the client row, the «A cobrar» summary (amount, price, discount), and the neutral line «La clienta tiene un pago en revisión.»

Do not add new styles. Spacing between the summary and the line follows the sibling boards (C04 footer gap on client; E-R05 on staff).
