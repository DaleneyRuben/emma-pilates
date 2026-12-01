// Shared pieces of the administrator's second batch on a phone (65-admin-*.cjs): «Facturas» and «Factura del pago», «Ver la app
// como…» with the strip it leaves over the app, «Sueldos», «Pagar sueldo», its lines and the person's QR, and the equipment faults
// as the administrator opens them from «Hoy». It exports no boards. Conventions are those of batch 9a (60-admin-0-piezas.cjs: the
// toast with its ×, the small empty state, the facts table, the amount as the main card) and of the approved E-D01, E-D02a, E-F01.
// Copy follows apps/staff-mobile/src: invoices/* (invoices-screen.tsx, invoice-screen.tsx, invoice-cards.tsx,
// invoice-picked-card.tsx, invoice-source-sheet.tsx, picked-pdf-viewer.tsx), impersonation/* (view-as-screen.tsx,
// impersonation-banner.tsx), profile/staff-profile-screen.tsx, administrator/salaries/* (salaries-screen.tsx, salary-format.ts,
// pay-salary-screen.tsx, pay-salary-rows.tsx, salary-sheets.tsx, salary-lines-screen.tsx, salary-payout-qr-screen.tsx,
// use-salary-receipt.ts), equipment-faults/* and mobile-core's FullScreenImage, ConfirmationSheet, ReceiptUploadingRow.
// Sample, Friday 27 November 2026 at 09:41. The administrator is Patricia Quispe; the coordinator Ana Méndez; the trainers Andrea
// Suárez (Achumani), Camila Rojas (Norte) and Daniela Ortiz (Achumani); the nutritionist Gabriela Rojas; the assistant Lorena Choque
// (Achumani). Invoices to upload (E-D01 «4»): Valeria Quiroga's Paquete de 12 clases (Bs 697, the QR confirmed at 08:20), Lorena
// Gutiérrez's Paquete de 8 clases (Bs 476, cash this morning, E-P06), Isabel Arce's Paquete de 8 clases (Bs 476) and Lucía
// Fernández's Paquete de 12 clases (Bs 697). Uploaded: Mariana Peña's current Paquete de 8 clases (a PDF, by Ana on jue 19 nov) and
// Sofía Guzmán's current Trimestral 36 clases (NIT 4512367 as on E-D04, by Patricia). Salaries (E-D01 «Bs 4.200 · 2 por pagar»):
// October is still to pay for Ana (Base Bs 3.000 + two 30-day new clients at Bs 50 + the Bs 400 bonus = Bs 3.500; her QR has a
// problem reported) and Gabriela (14 evaluations at Bs 50 = Bs 700, one a no-show). Everyone's November closes on 1 Dec (Ana's on
// 8 Dec, the coordinator's 7 days): Daniela's is Bs 1.950 as on E-M01 (30 classes at Bs 65). Andrea, Camila, Daniela (Bs 2.340, as
// on E-M01) and Lorena were paid their October on lun 2 nov. Faults: Achumani's Reformer 3 and Reformer 4 as on E-H06; Norte none.
const A = require('./60-admin-0-piezas.cjs');
const Z = require('./50-horario-0-piezas.cjs');
const Y = require('./25-hoy-y-caja-0-piezas.cjs');
const G = require('../client-phone/31-pago-0-piezas.cjs');
const FA = require('../client-phone/37-facturas-0-piezas.cjs');
const R = require('../client-phone/25-mis-reservas-0-piezas.cjs');
const CG = require('../client-phone/36-congelar-0-piezas.cjs');

const { X, I, K, P, S, C, SOMBRA, RADIO, T, h, tx, icon, screen, centro } = A;
const N = { hoy: 'E-D01.dc.html', perfil: 'E-F03.dc.html', facturas: 'E-D16.dc.html', subidas: 'E-D17.dc.html', factura: 'E-D19.dc.html', fuente: 'E-D20.dc.html', emitida: 'E-D21.dc.html',
  ampliada: 'E-D21b.dc.html', quitar: 'E-D21c.dc.html', pdf: 'E-D27.dc.html', foto: 'E-D28.dc.html', pdfGrande: 'E-D29.dc.html', fotoGrande: 'E-D30.dc.html', verComo: 'E-D23.dc.html',
  confirmar: 'E-D24.dc.html', agenda: 'E-D25.dc.html', salir: 'E-D01d.dc.html', sueldos: 'E-D31.dc.html', pagar: 'E-D32.dc.html', adjunto: 'E-D33.dc.html', pagado: 'E-D34.dc.html',
  lineas: 'E-D35.dc.html', qr: 'E-D36.dc.html', fallas: 'E-D37.dc.html', falla: 'E-D38.dc.html' };
const raya = (m = 12) => X.raya(m);
const velo = () => S.sheet({})[0];
// A white card of rows with the code's label on top (RowCard «label»): «Datos de la factura», «El equipo», «Más adelante».
const grupo = (label, list) => P.card([label && tx('etiqueta', label, 'display:block;padding:14px 14px 4px'), list.filter(Boolean).map((r, i) => [(i > 0 || label) && raya(), typeof r === 'string' ? r : P.row(r)])], 'overflow:hidden', { 'data-c': 'lista' });
// The way to the end of a task's content (the code pins it in FooterPanel; rule 27 puts it after the content).
const pie = (...kids) => h('div', { style: 'display:flex;flex-direction:column;gap:8px;margin-top:2px', 'data-c': 'pie-de-accion' }, kids);
const dos = (a, b) => h('div', 'display:flex;justify-content:space-around;gap:8px', a, b);
// BrandToast with its note under the title (two lines), placed over the home indicator on a task.
const toast2 = (title, note, bottom = 24) => R.toast(title, note).replace('bottom:104px', `bottom:${bottom}px`);
// A progress track as ReceiptUploadingRow and PickedPdf draw it: 6 pt on rosa 50 with its hairline, filled in rosa profundo.
const avance = (pct = 60) => h('span', 'display:flex;align-items:center;gap:8px', h('span', { style: `flex:1;height:6px;border-radius:3px;background:${C.r50};box-shadow:inset 0 0 0 1px ${C.r200};overflow:hidden`, role: 'progressbar', 'aria-label': 'Avance de la subida', 'aria-valuenow': String(pct) },
  h('span', `display:block;width:${pct}%;height:100%;background:${C.r600}`)), tx('secundario', `${pct} %`));

// --- Facturas ----------------------------------------------------------------------------------------------------------------------
// PersonRow: her initials, her name, «NIT … · plan» (or «subida por …»), the amount, the arrow.
const persona = (ini, name, sub, amount, href = N.factura) => ({ initials: ini, title: name, sub, amount, href });
const POR_SUBIR = [persona('VQ', 'Valeria Quiroga', 'NIT 6034521 · Paquete de 12 clases', 'Bs 697'), persona('LG', 'Lorena Gutiérrez', 'NIT 7012453 · Paquete de 8 clases', 'Bs 476'),
  persona('IA', 'Isabel Arce', 'NIT 5120988 · Paquete de 8 clases', 'Bs 476'), persona('SM', 'Silvia Mamani', 'NIT 4387219 · Paquete de 12 clases', 'Bs 697')];
const SUBIDAS = [persona('MP', 'Mariana Peña', 'NIT 3891245 · subida por Ana', 'Bs 476', 'E-D21a.dc.html'), persona('SG', 'Sofía Guzmán', 'NIT 4512367 · subida por Patricia', 'Bs 1.862', 'E-D21a.dc.html')];
// facturas(tab, body, count) — the list from Hoy's «Facturas por subir»: the tab bar stays on Pagos.
const facturas = (tab, body, count = 4) => screen({ tabs: A.tabs, on: 0, gap: 12, body: [P.title('Facturas', { back: 'Hoy', href: N.hoy }), P.seg([`Por subir · ${count}`, 'Subidas'], tab, [N.facturas, N.subidas]), ...body] });

// --- Factura del pago --------------------------------------------------------------------------------------------------------------
// The payments the boards open: who, the plan, the amount, the invoice data (null when she did not ask for one).
const PAGO = {
  valeria: { name: 'Valeria Quiroga', first: 'Valeria', plan: 'Paquete de 12 clases', amount: 'Bs 697', nit: '6034521' },
  mariana: { name: 'Mariana Peña', first: 'Mariana', plan: 'Paquete de 8 clases', amount: 'Bs 476', nit: '3891245' },
  carla: { name: 'Carla Mendoza', first: 'Carla', plan: 'Paquete de 4 clases', amount: 'Bs 289', nit: '5567012' },
  paula: { name: 'Paula Rivas', first: 'Paula', plan: 'Paquete de 4 clases', amount: 'Bs 289', nit: null },
};
// The amount as the main card (EmphasisCard): «Monto» with the payment's state, the amount, who and what.
const monto = (p, state) => X.main([X.entre(tx('etiqueta', 'Monto'), P.pill(state, 'white')), tx('cifra-grande', p.amount, 'margin-top:4px'), tx('cuerpo', `${p.name} · ${p.plan}`)], { pad: '18px 20px 20px', gap: 6 });
const datosFactura = (p) => grupo('Datos de la factura', p.nit ? [{ icon: 'doc', title: 'NIT o CI', right: p.nit, chev: false }, { icon: 'user', title: 'A nombre de', right: p.name, chev: false }]
  : [{ icon: 'doc', title: 'Sin factura', right: 'No la pidió', chev: false }]);
// InvoiceDropCard: a white box with a solid 400 edge and a dashed line inside it; it opens the same choice as «Elegir factura».
const caja = () => h('a', { style: `position:relative;display:flex;flex-direction:column;align-items:center;gap:8px;padding:22px 18px;border-radius:${RADIO.tarjeta}px;background:${C.blanco};border:1.5px solid ${C.r400};text-decoration:none;color:${C.r600};text-align:center`, href: N.fuente, 'data-c': 'campo-de-archivo', 'aria-label': 'Sube la factura emitida' },
  h('span', `position:absolute;inset:4.5px;border-radius:14px;border:1.5px dashed ${C.r400};pointer-events:none`), icon('doc', 28), tx('titulo-fila', 'Sube la factura emitida'), tx('secundario', 'Toca para elegir un PDF o una imagen, hasta 10 MB'));
// PickedInvoiceCard: the file she chose before it is sent («pdf», «subiendo», «fallo», «foto»), «Cambiar» and the × beside it;
// both turn to the dashed edge of an unavailable control while «Subir factura» sends it.
const ficha = (ic) => h('span', `width:40px;height:50px;border-radius:8px;background:${C.r50};box-shadow:inset 0 0 0 1px ${C.r200};display:inline-flex;align-items:center;justify-content:center;flex-shrink:0`, icon(ic, 22));
const cambiar = (off) => h('a', { style: `display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 12px;box-sizing:border-box;border-radius:12px;border:1.5px ${off ? `dashed ${C.r400}` : `solid ${C.r600}`};color:${C.r600};text-decoration:none;flex-shrink:0`, href: N.fuente, 'data-c': 'boton', 'aria-disabled': off ? 'true' : undefined }, tx('boton-chico', 'Cambiar'));
const equis = (off) => h('a', { style: `width:44px;height:44px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;color:${C.r600}`, href: N.factura, 'aria-label': 'Quitar archivo', 'aria-disabled': off ? 'true' : undefined },
  h('span', `width:36px;height:36px;border-radius:18px;background:${C.r50};border:1px ${off ? `dashed ${C.r400}` : `solid ${C.r200}`};box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center`, icon('x', 16)));
const PDF = 'factura-131.pdf';
const texto = (top, sub) => h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:3px', tx('titulo-fila', top), sub);
const elegido = (kind, o = {}) => P.card([
  kind === 'foto' ? [G.foto(N.fotoGrande), texto('Factura lista', tx('secundario', 'Foto · toca la miniatura para verla'))]
    : kind === 'subiendo' ? [ficha('doc'), texto('Subiendo factura', avance())]
      : h(kind === 'pdf' ? 'a' : 'span', { style: `flex:1;min-width:0;display:flex;align-items:center;gap:12px;text-decoration:none;color:${C.r600}`, href: kind === 'pdf' ? N.pdfGrande : undefined }, ficha('doc'), texto(PDF, tx('secundario', kind === 'fallo' ? 'No se pudo subir' : 'PDF · 2 páginas · 240 KB'))),
  cambiar(o.busy), equis(o.busy)], 'display:flex;align-items:center;gap:10px;padding:12px 4px 12px 14px', { 'data-c': 'archivo-elegido' });
// InvoiceFileCard: the uploaded file and who uploaded it; a photo adds «Ver factura» (it opens big), a PDF shows its first page.
const archivo = (o) => P.card([h('div', 'display:flex;align-items:center;gap:12px', o.pdf ? FA.hojaPdf(44, '', { label: 'Primera página de la factura', icon: 20 })
  : h('span', { style: `width:44px;height:56px;border-radius:8px;background:${C.r50};box-shadow:inset 0 0 0 1px ${C.r200};display:inline-flex;align-items:center;justify-content:center;flex-shrink:0`, role: 'img', 'aria-label': 'Foto de la factura' }, icon('camera', 22)),
  texto(o.file, tx('secundario', o.by))),
!o.pdf && h('a', { style: `display:flex;align-items:center;justify-content:space-between;min-height:48px;margin:2px -14px -14px;padding:0 14px;border-top:1px solid ${C.r100};text-decoration:none;color:${C.r600}`, href: N.ampliada }, tx('boton-chico', 'Ver factura'), icon('chev', 16))],
'padding:14px;display:flex;flex-direction:column;gap:10px', { 'data-c': 'factura-subida' });
// The footer (FooterPanel): the failure, then «Reintentar» with its two quiet ways out, or the button with the line on what
// uploading does, or once issued «Reemplazar» and «Quitar factura» (it removes, so Destructivo).
const pieFactura = (p, o = {}) => pie(o.failure && I.aviso(o.failure),
  o.retry ? [P.btn('Reintentar', { href: N.emitida }), dos(P.link('Elegir otro archivo', { href: N.fuente }), P.link('Cancelar', { href: N.factura }))]
    : o.issued ? dos(P.link('Reemplazar', { href: N.fuente }), P.link('Quitar factura', { danger: true, href: N.quitar }))
      : [P.btn(o.picked ? 'Subir factura' : 'Elegir factura', { href: o.picked ? N.emitida : N.fuente, busy: o.busy }), centro(`Al subirla, el pago queda como factura emitida y ${p.first} la ve en su app.`)]);
// factura(p, o) — the task from Facturas (no tab bar). o: state, body (what sits under the data), foot (false: no footer), over.
const factura = (p, o = {}) => K.tarea({ title: 'Factura del pago', back: 'Facturas', href: N.facturas, gap: 10, over: o.over, body: [monto(p, o.state || 'Confirmado'), datosFactura(p), o.body, o.foot !== false && pieFactura(p, o)] });
// The views that open over it: a light page with its title and «× Cerrar» (FullScreenImage «light», PickedPdfViewer), «Cerrar» drawn
// as the client's C10v draws it (the system's small outline button).
const cerrar = (href) => P.smallBtn('Cerrar', 'x', href).replace('align-self:flex-start', 'flex-shrink:0');
const vista = (o) => screen({ deco: 'none', bg: `background-color:${C.blanco};`, gap: 16, body: [h('div', { style: 'display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:44px;margin-top:7px', 'data-c': 'encabezado' },
  tx('titulo-pagina', o.title, 'flex:1;min-width:0;overflow-wrap:anywhere', { tag: 'h1', attrs: { style: `${T['titulo-pagina']}margin:0;flex:1;min-width:0;overflow-wrap:anywhere` } }), cerrar(o.back)), o.body, h('div', 'display:flex;flex-direction:column;gap:8px;margin-top:auto', P.btn('Cambiar', { kind: 'outline', href: N.fuente }))] });
const pagina = (body) => h('div', { style: `flex:1;min-height:0;display:flex;align-items:center;justify-content:center;border-radius:${RADIO.boton}px;background:${C.blanco};border:1.5px solid ${C.r400};padding:16px`, 'data-c': 'paginas' }, body);
const flechaPag = (dir, on) => h('a', { style: `width:44px;height:44px;display:inline-flex;align-items:center;justify-content:center;color:${on ? C.r600 : C.r500}`, href: '#', 'aria-label': dir === 'back' ? 'Página anterior' : 'Página siguiente', 'aria-disabled': on ? undefined : 'true' }, icon(dir, 20));
const paginas = (n, of) => [h('div', 'display:flex;align-items:center;justify-content:center;gap:12px', flechaPag('back', n > 1), tx('titulo-fila', `Página ${n} de ${of}`), flechaPag('chev', n < of)), tx('secundario', 'Desliza para pasar de página.', 'text-align:center')];

// --- Ver la app como… --------------------------------------------------------------------------------------------------------------
const EQUIPO = [['AS', 'Andrea Suárez', 'Instructora · Achumani'], ['CR', 'Camila Rojas', 'Instructora · Achumani, Norte'], ['DO', 'Daniela Ortiz', 'Instructora · Achumani'], ['LC', 'Lorena Choque', 'Asistente · Achumani'],
  ['GR', 'Gabriela Rojas', 'Nutricionista · Achumani, Norte'], ['AM', 'Ana Méndez', 'Coordinadora · Todas las sucursales']];
const NOTA_VER = 'Verás sus clases y su agenda durante 30 minutos. Sales cuando quieras desde la franja de arriba.';
// verComo({ body, over }) — from Perfil (a task: no tab bar): the soft note, then `body` (the team, its state).
const verComo = (body, over) => K.tarea({ title: 'Ver la app como…', back: 'Perfil', href: N.perfil, gap: 10, over, body: [P.note('eye', S.esc(NOTA_VER)), ...body] });
const equipo = () => [grupo('El equipo', EQUIPO.map(([ini, name, sub]) => ({ initials: ini, title: name, sub, href: N.confirmar }))), P.card(tx('secundario', 'Nunca aparece otra persona de administración.', 'display:block;text-align:center'), 'padding:12px 14px', { 'data-c': 'nota' })];
// ImpersonationBanner: the rosa profundo strip over the status bar while she sees the app as someone, «Salir» outlined in white.
const FRANJA = 112;
const franja = (name, role) => h('div', { style: `position:absolute;left:0;right:0;top:0;min-height:${FRANJA}px;box-sizing:border-box;padding:52px 16px 8px;background:${C.r600};color:${C.blanco};display:flex;align-items:center;gap:12px`, 'data-c': 'franja-viendo-como', role: 'banner' },
  icon('eye', 18), h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:1px', tx('titulo-fila', `Viendo como ${name}`), tx('secundario', `${role} · Quedan 27 min`)),
  h('a', { style: `display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 18px;box-sizing:border-box;border-radius:12px;border:1.5px solid ${C.blanco};color:${C.blanco};text-decoration:none;flex-shrink:0`, href: N.salir, 'aria-label': `Salir de ver como ${name}`, 'data-c': 'boton' }, tx('boton-chico', 'Salir')));
// Her Perfil while it is seen: her identity with no photo action and the note, «Tus pagos», «Ajustes» ending on «Dejar de ver
// como …», then the footer; no «Ayuda», no «Cerrar sesión».
const item = (ic, label, o = {}) => ({ pad: 5, icon: ic, title: label, right: o.right, pill: o.pill, href: o.href || '#', chev: true });
const identidad = (ini, name, role, mail, phone) => h('div', 'display:flex;align-items:center;gap:14px;margin-top:2px;padding-left:4px', X.cara(ini, 68),
  h('div', 'display:flex;flex-direction:column;gap:2px;min-width:0', tx('titulo-bloque', name), tx('compacto-600', role), tx('secundario', mail), tx('secundario', phone)));
const pieApp = () => h('div', { style: 'display:flex;flex-direction:column;align-items:center;margin-top:8px', 'data-c': 'pie' }, tx('secundario', 'Emma Pilates Studio · versión 1.3.0', 'text-align:center'),
  h('a', { style: `display:inline-flex;align-items:center;min-height:44px;color:${C.r600}`, href: '#' }, tx('enlace-secundario', 'Política de privacidad')));
// `scroll` draws it scrolled: the title passes under the strip so the footer clears the tab bar.
const perfilVisto = (o) => screen({ tabs: o.tabs, on: o.on, top: FRANJA + 10 - (o.scroll || 0), gap: 8, deco: 'none', bg: `background-color:${C.r50};`, over: [franja(o.name, o.role), o.over], body: [P.title('Perfil'), identidad(...o.who),
  tx('secundario', `Mientras ves la app como ${o.first}, su foto, su contraseña, sus comentarios y su sesión son solo suyos.`, 'padding-left:4px'),
  P.sec('Tus pagos'), P.rows(o.pay), P.sec('Ajustes'), P.rows([item('bell', 'Notificaciones', { pill: [o.unread, 'solid'] }), item('out', `Dejar de ver como ${o.first}`, { href: N.salir })]), pieApp()] });

// --- Sueldos -----------------------------------------------------------------------------------------------------------------------
// A salary row (PersonRow with its detail icon): the role, «QR con problema» (stronger, with the alert), «Desde el …», «Pagado …».
const sueldo = (o) => h(o.href ? 'a' : 'div', { style: `display:flex;align-items:center;gap:10px;padding:10px 12px;min-height:56px;box-sizing:border-box;text-decoration:none;color:${C.r600}`, href: o.href, 'data-c': 'fila' }, P.avatar(o.ini),
  h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:2px', tx('titulo-fila', o.name), h('span', 'display:flex;align-items:center;gap:5px', o.icon && icon(o.icon, 14), tx(o.strong ? 'compacto-600' : 'secundario', o.detail))),
  tx('titulo-lista', o.amount, 'white-space:nowrap'), o.href && icon('chev', 16));
const ANA = { ini: 'AM', name: 'Ana Méndez', detail: 'QR con problema', icon: 'alert', strong: true, amount: 'Bs 3.500', href: 'E-D32c.dc.html' };
const GABRIELA = { ini: 'GR', name: 'Gabriela Rojas', detail: 'Nutricionista', amount: 'Bs 700', href: N.pagar };
const luego = (ini, name, amount, day = '1 dic') => ({ ini, name, detail: `Desde el ${day}`, icon: 'clock', amount });
const MAS_ADELANTE = [luego('AM', 'Ana Méndez', 'Bs 3.050', '8 dic'), luego('AS', 'Andrea Suárez', 'Bs 1.592'), luego('CR', 'Camila Rojas', 'Bs 1.430'), luego('DO', 'Daniela Ortiz', 'Bs 1.950'), luego('GR', 'Gabriela Rojas', 'Bs 550'), luego('LC', 'Lorena Choque', 'Bs 2.800')];
const pagado = (ini, name, amount, day = 'el 2 nov') => ({ ini, name, detail: `Pagado ${day}`, icon: 'check', amount });
const PAGADO = [pagado('AS', 'Andrea Suárez', 'Bs 1.625'), pagado('CR', 'Camila Rojas', 'Bs 1.495'), pagado('DO', 'Daniela Ortiz', 'Bs 2.340'), pagado('LC', 'Lorena Choque', 'Bs 2.800')];
const filas = (label, list) => P.card([label && tx('etiqueta', label, 'display:block;padding:14px 14px 4px'), list.map((r, i) => [(i > 0 || label) && raya(), sueldo(r)])], 'overflow:hidden', { 'data-c': 'lista' });
// What is left to pay leads as the main card, «Por pagar · N», the amount and «en total» (no action: the rows open).
const porPagar = (n, amount) => P.hero({ ey: `Por pagar · ${n}`, title: `${amount} <span style="font-family:'Work Sans',sans-serif;font-size:19px;font-weight:700;line-height:1.3">en total</span>`, raw: true, big: true, textW: 300 })
  .replace(/<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:\d+px;position:relative;min-height:44px"><span><\/span><\/div>/, '<div style="height:12px"></div>');
const cabezaSueldos = () => P.title('Sueldos', { back: 'Hoy', href: N.hoy });
const sueldos = (body, over) => screen({ tabs: A.tabs, on: 0, gap: 10, over, body: [cabezaSueldos(), ...body] });

// --- Pagar sueldo ------------------------------------------------------------------------------------------------------------------
// The person paid: the eyebrow (role · month) and her name under the way back to Sueldos (ScreenHeader).
const PERSONA = {
  gabriela: { eyebrow: 'Nutricionista · octubre', name: 'Gabriela Rojas', first: 'Gabriela', amount: 'Bs 700', cents: 'Bs 700,00', note: '14 evaluaciones × Bs 50', lines: ['Evaluaciones', '13 hechas · 1 no vino'], qr: 'Ver' },
  lorena: { eyebrow: 'Asistente · octubre', name: 'Lorena Choque', first: 'Lorena', amount: 'Bs 2.800', cents: 'Bs 2.800,00', note: 'Sueldo mensual de octubre', qr: 'Ver' },
  camila: { eyebrow: 'Instructora · octubre', name: 'Camila Rojas', first: 'Camila', amount: 'Bs 865,30', cents: 'Bs 865,30', note: '12 clases y 2 comisiones', lines: ['Clases', '10 dictadas · 2 por mínimo'], qr: 'Ver' },
  ana: { eyebrow: 'Coordinadora · octubre', name: 'Ana Méndez', first: 'Ana', amount: 'Bs 3.500', cents: 'Bs 3.500,00', note: 'Base Bs 3.000, 2 clientas nuevas y bono', lines: ['Clientas nuevas', '2'], qr: 'Con problema' },
};
const cabezaPago = (eyebrow, name, back = 'Sueldos', href = N.sueldos) => h('div', { style: 'display:flex;flex-direction:column;gap:4px', 'data-c': 'encabezado' }, X.volver(back, href), eyebrow && tx('etiqueta', eyebrow, 'margin-top:4px'), X.h1(name));
const tareaPago = (head, body, over) => screen({ deco: 'none', bg: K.BG, gap: 10, over, body: [head, ...body] });
const vasAPagar = (p) => X.main([tx('etiqueta', 'Vas a pagar'), tx('cifra-grande', p.amount, 'margin-top:4px'), tx('compacto', p.note, 'margin-top:2px')], { pad: '18px 20px 20px' });
// ChangeRow: the quiet label, what she chose, «Cambiar»; the whole row opens its sheet.
const cambio = (label, value, href) => h('a', { style: `display:flex;align-items:center;gap:12px;min-height:64px;padding:8px 14px;box-sizing:border-box;text-decoration:none;color:${C.r600}`, href, 'data-c': 'fila' },
  h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:1px', tx('secundario', label), tx('titulo-fila', value)), tx('enlace', 'Cambiar'));
// ValueLinkRow: the label, a quiet value at the end (with its icon) and the arrow when it opens something.
const valor = (label, value, o = {}) => h(o.href ? 'a' : 'div', { style: `display:flex;align-items:center;gap:10px;min-height:52px;padding:0 14px;box-sizing:border-box;text-decoration:none;color:${C.r600}`, href: o.href, 'data-c': 'fila' },
  tx('titulo-fila', label, 'flex:1;min-width:0'), h('span', 'display:inline-flex;align-items:center;gap:6px', o.icon && icon(o.icon, 16), tx('compacto', value)), o.href && icon('chev', 16));
// The receipt row: «Adjuntar», «✓ Adjunto», «Preparando foto…», or the photo on its way up with its progress.
const recibo = (st) => (st === 'ok' ? valor('Comprobante', 'Adjunto', { icon: 'check', href: N.adjunto })
  : st === 'preparing' ? h('div', { style: 'display:flex;align-items:center;gap:12px;min-height:60px;padding:8px 14px;box-sizing:border-box', 'data-c': 'fila', 'aria-busy': 'true' }, G.disco('upload'), tx('titulo-fila', 'Preparando foto…', 'flex:1;min-width:0'))
    : st === 'uploading' ? h('div', { style: 'display:flex;align-items:center;gap:12px;min-height:64px;padding:8px 14px;box-sizing:border-box', 'data-c': 'fila', 'aria-busy': 'true' }, G.foto(), h('span', 'flex:1;min-width:0;display:flex;flex-direction:column;gap:8px', tx('titulo-fila', 'Subiendo comprobante'), avance()))
      : valor('Comprobante', 'Adjuntar', { href: N.adjunto }));
// pagar(p, { receipt, notes, busy, qr, over }) — E-D32: the amount, its two changes, the lines, the QR and the receipt, any
// SoftNote, then «Marcar como pagado» (off with its reason until the receipt is up) and the line on who is told.
const pagar = (p, o = {}) => { const ready = o.receipt === 'ok'; const qr = o.qr || p.qr;
  return tareaPago(cabezaPago(p.eyebrow, p.name), [vasAPagar(p),
    P.card([cambio('Monto', o.cents || p.cents, 'E-D32e.dc.html'), raya(), cambio('Fecha del pago', 'Hoy, vie 27 nov', 'E-D32g.dc.html')], 'overflow:hidden', { 'data-c': 'lista' }),
    P.card([p.lines && [valor(p.lines[0], p.lines[1], { href: N.lineas }), raya()], valor('QR de cobro', qr, { href: qr === 'Sin subir' ? undefined : N.qr }), raya(), recibo(o.receipt)], 'overflow:hidden', { 'data-c': 'lista' }),
    ...(o.notes || []).map((t) => h('div', { role: 'alert' }, P.note('alert', S.esc(t)))),
    pie(P.btn('Marcar como pagado', ready ? { href: N.pagado, busy: o.busy } : { kind: 'off' }), centro(ready ? `Le avisamos a ${p.first} y lo ve en Mis pagos.` : 'Adjunta el comprobante para marcarlo como pagado.'))], o.over); };
// The two sheets of the amount and the day (ConfirmationSheet «primary»): the action, its reason when off, «Volver».
const acciones = (label, href, off) => [P.btn(label, off ? { kind: 'off' } : { href }), off && centro(off), P.link('Volver', { href: N.pagar })];
const campoMonto = (value) => h('div', { style: `display:flex;align-items:center;gap:12px;height:88px;padding:0 20px;box-sizing:border-box;border-radius:${RADIO.boton}px;background:${C.blanco};border:2px solid ${C.r600}`, 'data-c': 'campo', role: 'textbox', 'aria-label': '¿Cuánto le pagas?' },
  tx('titulo-fila', 'Bs'), tx('cifra-grande', value), h('span', `width:2px;height:36px;background:${C.r600};margin-left:-8px`));
const hojaMonto = (value, off) => S.sheet({ title: 'Monto', body: [campoMonto(value), tx('cuerpo', 'Si le pagas otro monto, en Mis pagos ve lo que le pagaste.')], actions: acciones('Usar este monto', N.pagar, off && 'Escribe un monto mayor a cero.') });
const hojaFecha = (line) => S.sheet({ title: 'Fecha del pago', body: [P.card(CG.mes({ month: 'nov', today: 27, start: 27, end: 27, off: (d) => d > 27, prev: false, next: false }), 'padding:4px 10px 8px', { 'data-c': 'tarjeta-calendario' }), tx('cuerpo', line)],
  actions: acciones('Usar esta fecha', N.pagar) });

// --- Detalle del sueldo y QR de cobro ----------------------------------------------------------------------------------------------
const linea = (detail, amount) => h('div', { style: 'display:flex;align-items:center;gap:12px;min-height:52px;padding:8px 14px;box-sizing:border-box', 'data-c': 'fila' }, tx('cuerpo', detail, 'flex:1;min-width:0'), tx('titulo-fila', amount, 'white-space:nowrap'));
const EVALUACIONES = [['jue 1 oct', 'Isabel Arce'], ['vie 2 oct', 'Lucía Fernández'], ['mar 6 oct', 'Valeria Quiroga'], ['jue 8 oct', 'Sofía Guzmán · no vino'], ['lun 12 oct', 'Mariana Peña'], ['mié 14 oct', 'Paola Méndez'],
  ['vie 16 oct', 'Carolina Vega'], ['mar 20 oct', 'Rocío Vargas'], ['jue 22 oct', 'Natalia Cruz'], ['sáb 24 oct', 'Paula Rivas'], ['mar 27 oct', 'Carla Mendoza'], ['jue 29 oct', 'Lorena Gutiérrez'], ['vie 30 oct', 'Valeria Mendoza'], ['sáb 31 oct', 'Gilian Tejada']];
// The QR screen: «QR de cobro» over her name, from Pagar sueldo (a task).
const cabezaQr = (name = 'Gabriela Rojas') => cabezaPago('QR de cobro', name, 'Pagar sueldo', N.pagar);
const qrGrande = () => P.card([h('span', `padding:12px;border-radius:16px;background:${C.blanco};box-shadow:inset 0 0 0 1px ${C.r200}`, G.qr(236)), tx('cuerpo', 'Escanéalo desde la app de tu banco.')], 'display:flex;flex-direction:column;align-items:center;gap:12px;padding:22px 16px 16px', { 'data-c': 'qr' });
const hojaProblema = (o = {}) => S.sheet({ title: '¿Qué problema tiene?', body: [S.field({ label: 'Problema (opcional)', value: o.value, placeholder: '', focus: !!o.value, hint: 'Ej.: no se puede leer' }),
  tx('cuerpo', o.failure || 'Gabriela recibe un aviso para subir un QR nuevo.')], actions: [P.btn('Avisar a Gabriela', { href: 'E-D36c.dc.html', busy: o.busy }), P.link('Volver', { href: N.qr })] });

// --- Fallas de equipos (administradora) --------------------------------------------------------------------------------------------
// From Hoy's tile: the tab bar stays on Pagos, the way back is «Hoy». The branch line only with two branches or more.
const fallas = (o) => screen({ tabs: A.tabs, on: 0, gap: 12, deco: 'none', over: o.over, body: [P.title('Fallas de equipos', { back: 'Hoy', href: N.hoy }), o.branch, P.seg([`Abiertas · ${o.count}`, 'Resueltas'], o.tab || 0), ...(o.body || [])] });
// BranchField opened: each branch with its open faults counted on its choice («Achumani · 2»; Norte has none).
const sucursalAbierta = () => P.card([A.sucursal('Achumani', false)[0], h('div', 'padding:2px 0 6px', P.chips(['Achumani · 2', 'Norte'], 0, true))], 'padding:4px 14px', { 'data-c': 'sucursal' });
const BALONES = { title: 'Balones · 1 dañado', text: 'Un balón se pinchó en la clase de las 08:00 y ya no se infla.', by: 'Daniela Ortiz', when: 'vie 27 nov, 08:55' };
const escribio = (text) => P.card([tx('secundario', 'Lo que escribió'), tx('cuerpo', text)], 'padding:12px 16px;display:flex;flex-direction:column;gap:6px');
// One fault by quantity (no «Fuera de servicio» card): what she wrote, the facts, the failure, «Marcar resuelta».
const fallaBalones = (o = {}) => screen({ tabs: A.tabs, on: 0, gap: 12, deco: 'none', over: o.over, body: [P.title(BALONES.title, { back: 'Fallas de equipos', href: N.fallas, sub: 'Falla abierta · Achumani' }), escribio(BALONES.text),
  S.facts([['Reportó', BALONES.by], ['Cuándo', BALONES.when], ['Sucursal', 'Achumani']]), o.failure && I.aviso(o.failure), h('div', 'height:2px'), P.btn('Marcar resuelta', { href: 'E-D38a.dc.html' })] });

module.exports = [];
Object.assign(module.exports, { A, Z, Y, G, FA, R, CG, N, raya, velo, grupo, pie, dos, toast2, avance, persona, POR_SUBIR, SUBIDAS, facturas, PAGO, monto, datosFactura, caja, ficha, cambiar, equis, PDF, elegido, archivo, pieFactura, factura,
  cerrar, vista, pagina, paginas, EQUIPO, NOTA_VER, verComo, equipo, FRANJA, franja, item, identidad, pieApp, perfilVisto, sueldo, ANA, GABRIELA, MAS_ADELANTE, PAGADO, filas, porPagar, cabezaSueldos, sueldos,
  PERSONA, cabezaPago, tareaPago, vasAPagar, cambio, valor, recibo, pagar, acciones, campoMonto, hojaMonto, hojaFecha, linea, EVALUACIONES, cabezaQr, qrGrande, hojaProblema, fallas, sucursalAbierta, BALONES, escribio, fallaBalones,
  X, I, K, P, S, C, SOMBRA, RADIO, T, h, tx, icon, screen, centro });
