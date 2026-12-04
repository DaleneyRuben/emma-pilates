# Follow-up — Client registration: no WhatsApp line under «Celular»

Targets: the fourteen client phone «Regístrate» boards that draw the phone field without an error, `design/client/phone/C01b`, `C01b2c`, `C01b2d`, `C01b2f`, `C01b2g`, `C01b2h`, `C01b3`, `C01b4`, `C01b5`, `C01b5b`, `C01b6`, `C01b8`, `C01b8b` and `C01b9`, and the client tablet board `design/client/tablet/01Tb-crea-tu-cuenta`.

Written on 2026-12-04. The owner asked to remove the line «Te escribimos por WhatsApp si hace falta.» under the «Celular» field when a Client creates her account. From here on, read [236](./236-phone-field-prefix-with-flag.md)'s helper line under the phone field on C01b as removed.

## The change

1. Under «Celular» there is no helper line. The field is the label, the «🇧🇴 +591» prefix and the digits, and nothing under them.
2. A phone error still shows under the field, in Destructivo, as before (`C01b2`, `C01b2a`, `C01b2b`, `C01b2e` are unchanged).
3. In the redesign kit the shared phone field (`10-acceso-0-base.cjs`) draws no helper, so «Editar perfil» (`55-cuenta-0-piezas.cjs`) and the staff «Nueva clienta» form (`30-clientas-0-piezas.cjs`) no longer strip it by hand. Their boards do not change.

## Unchanged

Everything else on these boards, the other fields' hints («Ej.: tu@correo.com», «Mínimo 8 caracteres») included, and every other board.
