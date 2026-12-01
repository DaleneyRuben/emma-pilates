// Staff tablet, batch 10b · Mis pagos, the enlarged image and the two Android boards (ET-A-64 … ET-A-69). Words and sample as the phone
// boards E-M01, E-M01d (staff-phone/75-pagos-a-mis-pagos.cjs, 05-referencia-d-cuenta.cjs), E-M06 (75-pagos-b-liquidacion.cjs), E-M07
// (75-pagos-c-concepto.cjs), E-M09b (75-pagos-d-qr.cjs), the tablet reference S01T and E-C05's country list (the client's «Elige el país»
// boards, client-phone/10-acceso-b-crea-tu-cuenta.cjs, hold the same rows).
// M01dT · profile/staff-pay-screen.tsx:78, :107 and :133: «Último pago» and the history in a centred column of 560 (ET-A-64). The
//   reference M01T draws Mis pagos as the owner's list and detail; this state keeps the code's column because the phone sample has no
//   statement for Andrea Suárez's paid period (dom 1 nov – mar 17 nov) to put beside it — an open decision.
// M06T, M07T · pay-statement-screen.tsx:48, :81 and pay-group-screen.tsx:80, :133 push each level in the same 560 column. The boards draw
//   the owner's list and detail, as M01T: Daniela's history with October chosen and its statement beside it (ET-A-65); that statement
//   with «Clases dictadas» chosen and its classes per day beside it (ET-A-66). The total rides once (rule 19): M06T's list drops M01's
//   «En curso» card, as M01T does. Both keep the trainer's tabs with Mis pagos open, as the phone boards.
// M09bT · mobile-core ui/full-screen-image.tsx:147-148: the light viewer, the title and «Cerrar» across the page, the QR in a phone-width
//   column (`maxWidth: 480`), the note centred under it (ET-A-67).
// S01T2 · mobile-core ui/tab-bar.tsx:44-49 and :63-66 on Android: a slimmer pill (2 pt of padding instead of 8, 1 pt between icon and
//   label instead of 3) and under the bar 4 pt plus the gesture bar's whole inset, where iOS spares 14 pt of the home indicator's. In
//   the floating bar of the redesign that is a 56 pt capsule (68 on iOS) resting 4 pt above the 24 pt gesture area, the system's
//   handle drawn in it; over the assistant's Hoy of the reference S01T (ET-A-68). Same 834 × 1194 frame as the rest of the surface.
// C05T2 · mobile-core ui/country-picker.tsx:38 and :56 on Android: a full-screen white page, the back arrow and the search in the top
//   bar (`barSearch`), the title «Elige el país» only for screen readers (:96-100), then Bolivia chosen, «Frecuentes» and «Todos los
//   países» A–Z (packages/phone-number). No visible header, so the screen is marked `data-sin-encabezado` (ET-A-69).
const Q = require('./15-0-piezas.cjs');

const { Y, C, h, tx, icon, screen, W, H, fone, tablet, marcar, enPanel } = Q;
const board = Y.board('Equipo en tablet · mis pagos, imagen en grande y Android');
const tabs = Y.TABS.trainer;

// --- Mis pagos · último pago (columna de 560) -------------------------------------------------------------------------------------------
const [cabezaUltimo, ...ultimo] = fone('E-M01d').kids;
const ultimoPago = Y.raiz({ tabs, on: 1, gap: 12, body: [cabezaUltimo, Y.columna(560, ultimo.map(Y.ancha), 12)] });

// --- Liquidación al lado de su lista ------------------------------------------------------------------------------------------------------
const [cabezaPagos, , historial, meses, qr] = fone('E-M01').kids;
const [cabezaLiq, ...liquidacion] = fone('E-M06').kids;
const [cabezaDia, ...porDia] = fone('E-M07').kids;
const dividida = (lista, detalle) => Y.raiz({ tabs, on: 1, deco: 'none', body: Y.dividida(lista, detalle) });
const conLiquidacion = dividida([cabezaPagos, historial, marcar(meses, 2), qr], [enPanel(cabezaLiq), ...liquidacion]);
const [total, pagado, barra, conceptos, pista] = liquidacion;
const conDias = dividida([cabezaLiq, total, pagado, barra, marcar(conceptos, 1), pista], [enPanel(cabezaDia), ...porDia]);

// --- Imagen en grande ------------------------------------------------------------------------------------------------------------------
const [cabezaQr, imagen, nota] = fone('E-M09b').kids;
const grande = screen({ w: W, h: H, side: 16, deco: 'none', bg: `background-color:${C.r50};`, gap: 16,
  body: [cabezaQr, Y.columna(480, [imagen.replace('width:300px;height:300px', 'width:446px;height:446px').replace(/<svg width="126" height="126"/, '<svg width="180" height="180"'), nota], 16)] });

// --- Barra de pestañas en Android -------------------------------------------------------------------------------------------------------
const GESTO = 24;
const asa = h('span', { style: `position:absolute;left:50%;bottom:${GESTO / 2 - 2}px;width:108px;height:4px;margin-left:-54px;border-radius:2px;background:${C.r400}`, role: 'img', 'aria-label': 'Barra de gestos del sistema' });
const android = (html) => html.replace('bottom:22px;height:68px;border-radius:34px', `bottom:${GESTO + 4}px;height:56px;border-radius:28px`)
  .split('gap:3px;min-height:56px;color').join('gap:1px;min-height:48px;color').replace('margin-top:-6px', 'margin-top:0;width:32px;height:32px');
const hoyS01 = tablet('E-S01T-hoy.dc.html').kids;
const hoyAndroid = android(Y.raiz({ tabs: Y.TABS.assistant, on: 0, over: asa, body: hoyS01 }));

// --- Selector de país en Android --------------------------------------------------------------------------------------------------------
const PAISES = [['🇦🇫', 'Afganistán', '93'], ['🇦🇱', 'Albania', '355'], ['🇩🇪', 'Alemania', '49'], ['🇦🇩', 'Andorra', '376'], ['🇦🇴', 'Angola', '244'], ['🇦🇮', 'Anguila', '1'],
  ['🇦🇬', 'Antigua y Barbuda', '1'], ['🇸🇦', 'Arabia Saudí', '966'], ['🇩🇿', 'Argelia', '213'], ['🇦🇷', 'Argentina', '54'], ['🇦🇲', 'Armenia', '374'], ['🇦🇼', 'Aruba', '297']];
const FRECUENTES = [['🇦🇷', 'Argentina', '54'], ['🇧🇷', 'Brasil', '55'], ['🇨🇱', 'Chile', '56'], ['🇵🇪', 'Perú', '51'], ['🇵🇾', 'Paraguay', '595']];
const pais = ([flag, name, dial], sel) => h('a', { style: `display:flex;align-items:center;gap:14px;min-height:52px;padding:0 24px;text-decoration:none;${sel ? `background:${C.r600};color:${C.blanco}` : `color:${C.r600}`}`, href: '#', 'data-sel': sel ? '1' : undefined, 'aria-label': `${name}, +${dial}` },
  tx('destacado', flag), tx('cuerpo', name, 'flex:1;min-width:0'), tx('cuerpo', `+${dial}`), sel && icon('check', 18));
const grupo = (text) => tx('etiqueta', text, 'display:block;padding:16px 24px 6px');
const barraBusqueda = h('div', { style: `display:flex;align-items:center;gap:4px;padding:0 4px;background:${C.blanco}`, 'data-c': 'barra-de-busqueda' },
  h('a', { style: `width:48px;height:48px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;color:${C.r600}`, href: 'E-C05T-nueva-clienta.dc.html', 'aria-label': 'Volver' }, icon('back', 22)),
  h('label', { style: 'flex:1;min-width:0;display:flex;align-items:center;min-height:56px', 'data-c': 'campo', 'aria-label': 'Buscar país o código' }, tx('cuerpo', 'Buscar país o código', 'font-style:italic')));
const selector = screen({ w: W, h: H, side: 0, top: 48, deco: 'none', bg: `background-color:${C.blanco};`, gap: 0, body: [barraBusqueda,
  h('div', { style: 'display:flex;flex-direction:column', role: 'list', 'aria-label': 'Elige el país' }, pais(['🇧🇴', 'Bolivia', '591'], true), grupo('Frecuentes'), FRECUENTES.map((p) => pais(p)), grupo('Todos los países'), PAISES.map((p) => pais(p)))] })
  .replace('data-c="pantalla"', 'data-c="pantalla" data-sin-encabezado="1"');

module.exports = [
  board('E-M01dT-mis-pagos-ultimo-pago.dc.html', 'M01dT · Mis pagos · último pago (columna de 560)', ultimoPago, ['ET-A-64']),
  board('E-M06T-liquidacion.dc.html', 'M06T · Liquidación · pagada, al lado del historial (octubre de Daniela)', conLiquidacion, ['ET-A-65']),
  board('E-M07T-liquidacion-por-dia.dc.html', 'M07T · Liquidación · un concepto por día, al lado de la liquidación', conDias, ['ET-A-66']),
  board('E-M09bT-imagen-en-grande.dc.html', 'M09bT · Imagen en grande · QR de cobro (columna de 480)', grande, ['ET-A-67']),
  board('E-S01T2-hoy-android.dc.html', 'S01T2 · Hoy · asistente en tablet Android (barra de pestañas de Android)', hoyAndroid, ['ET-A-68']),
  board('E-C05T2-selector-de-pais-android.dc.html', 'C05T2 · Nueva clienta · selector de país abierto en tablet Android', selector, ['ET-A-69']),
];
