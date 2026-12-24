// Follow-ups 350 and 352: client boards that had fallen behind the texts approved in the 1.7.0 audit or behind the app.
// Runs last: conexion.cjs and salud/ still draw from the boards as they were before these corrections.
const fs = require('fs');
const path = require('path');

const RETIRADOS = ['phone/C12h2-mi-plan-congelar-no-disponible-fin-del-plan', 'phone/C12j4-congelar-plan-plazo-terminado'].map((x) => `${x}.dc.html`);
const TITULOS = {
  'phone/C13u-evaluacion-mes-usado.dc.html': 'C13u · Evaluación · sin horarios, con la gratis ya usada',
  'phone/C13k4-evaluacion-otra-mes-usado.dc.html': 'C13k4 · Evaluación · otra: sin horarios',
};
const SPAN = (size, weight, line) => `<span style="font-family:'Fira Sans',sans-serif;font-size:${size}px;font-weight:${weight};line-height:${line}">`;

const corregir = (design) => {
  const dir = path.join(design, 'client');
  const files = [];
  const lee = (name) => fs.readFileSync(path.join(dir, name), 'utf8');
  const cambia = (s, a, b, from) => {
    const veces = typeof a === 'string' ? s.split(a).length - 1 : [...s.matchAll(new RegExp(a.source, 'g'))].length;
    if (veces !== 1) throw new Error(`350: ${from} has ${veces} times ${a}`);
    return s.replace(a, typeof b === 'function' ? b : () => b);
  };
  const guarda = (name, html) => { fs.writeFileSync(path.join(dir, name), html); files.push(`client/${name}`); };
  const corrige = (name, ...pares) => guarda(name, pares.reduce((s, [a, b]) => cambia(s, a, b, name), lee(name)));
  const trozo = (name, rx) => { const m = lee(name).match(rx); if (!m) throw new Error(`350: ${name} no longer has ${rx}`); return m[0]; };
  const variantes = (base) => ['', '-horizontal', '-android'].map((x) => `tablet/${base}${x}.dc.html`);

  // --- Pieces copied from approved boards, read before anything changes. ---
  const avisoRojo = trozo('phone/C05i-mis-reservas-dentro-de-la-ventana.dc.html', /<div role="alert"><div style="[^"]*" data-c="aviso">.*?<\/div><\/div>/);
  // Inside the window the class is deducted, so the link opens the late cancellation of C04z2, not C05c.
  const tarde = ['href="C05c-cancelar-reserva.dc.html"', 'href="C04z2-detalle-cancelacion-tardia.dc.html"'];
  const cancelar = trozo('phone/C05q-mis-reservas-sin-conexion.dc.html', /<a [^>]*href="C05c-cancelar-reserva\.dc\.html">(?:(?!<\/a>).)*>Cancelar reserva<.*?<\/a>/).replace(...tarde);
  const limite = trozo('phone/C05c-cancelar-reserva.dc.html', /<div style="[^"]*border-top:1px solid #C8A09D[^"]*">(?:(?!<\/div>).)*Cancela y vuelve a tu plan hasta(?:(?!<\/div>).)*<\/div>/);
  const anillo = trozo('phone/C04p5-detalle-reservada-cancelando.dc.html', /<span style="width:16px;height:16px;border-radius:8px;border:2px solid #D8C9BB;border-top-color:#A04640;box-sizing:border-box"><\/span>/);
  const enlaceDeFila = trozo('phone/C05l-mis-reservas-solo-lista-de-espera.dc.html', /<a style="[^"]*margin:-8px 0 0 70px;[^>]*>.*?<\/a>/);
  const tarjetaInicio = trozo('tablet/02T Inicio (Tablet).dc.html', /<div style="[^"]*" data-c="tarjeta-principal">.*?Ver mi reserva<\/span><svg.*?<\/svg><\/a><\/div><\/div>/);

  // --- Inicio without a plan (C02b is the current drawing). ---
  const linea = (texto) => `${SPAN(14, 400, 1.35)}${texto}</span>`;
  const bajoElPlan = /<div style="max-width:214px;display:flex"><span [^>]*>Mat y Reformer · paga por QR o en el estudio<\/span><\/div>/;
  corrige('phone/C02b2-inicio-sin-plan-evaluacion-reservada.dc.html', [bajoElPlan, ''], [linea('Mira los horarios'), '']);
  corrige('phone/C02j-inicio-codigo-no-activo.dc.html', [bajoElPlan, ''], [linea('Mira los horarios'), ''], [linea('Agenda tu cita'), '']);

  // --- A link is Rosa profundo. ---
  for (const n of ['phone/C19b-notificaciones-vacio', 'phone/C19h-notificaciones-lista-permiso-apagado', 'tablet/19Tb-notificaciones-vacio']) corrige(`${n}.dc.html`, [/text-decoration:none;color:inherit;(?=[^>]*><span [^>]*>Abrir Ajustes<)/, 'text-decoration:none;color:#93615D;']);

  // --- The summary box appears from three wrong fields. ---
  for (const n of ['C22b2-editar-perfil-correo-no-valido', 'C22b3-editar-perfil-celular-no-valido']) corrige(`phone/${n}.dc.html`, [/<div style="[^"]*" data-c="aviso" role="alert"><svg(?:(?!<\/svg>).)*<\/svg><span [^>]*><span [^>]*>Falta 1 dato para guardar<\/span><span [^>]*>[^<]*<\/span><\/span><\/div>/, '']);

  // --- Approved texts: evaluation, waitlist, pause. ---
  const SIN = 'No hay horarios por ahora.';
  const mesUsado = /(?<=>)Ya usaste tu evaluación de este mes\.<\/span><span [^>]*>Podrás agendar otra desde el 1 de diciembre\.(?=<)/;
  const titulo = (n) => [/<title>[^<]*<\/title>/, `<title>${TITULOS[n]}</title>`];
  for (const n of ['C13n-evaluacion-sin-horarios', 'C13n2-evaluacion-anteriores-etiquetas']) corrige(`phone/${n}.dc.html`, ['No hay horarios disponibles por ahora.', SIN]);
  for (const n of Object.keys(TITULOS)) corrige(n, titulo(n), [mesUsado, SIN]);
  corrige('phone/C13x-evaluacion-hoja-cancelar.dc.html', ['Podrás reservar otra evaluación para este mes.', 'Podrás reservar otra.']);
  corrige('phone/C13k-evaluacion-otra-sin-plan.dc.html', ['Cuesta Bs 100 con tu plan.', 'Cuesta Bs 100.']);
  for (const n of ['phone/C28-como-funciona-el-estudio', 'phone/C28b-como-funciona-el-estudio-invitada', 'tablet/28T-como-funciona-el-estudio', 'tablet/28Tb-como-funciona-el-estudio-invitada']) corrige(`${n}.dc.html`, ['No usa clases. Te avisamos si hay lugar.', 'Si hay lugar, te reservamos y te avisamos.']);
  for (const n of ['phone/C19s', 'tablet/19Ts']) corrige(`${n}-notificaciones-pausa-aprobada-con-reserva-cancelada.dc.html`, ['Del 30 nov al 5 dic: tu plan ahora vence', 'Tu plan ahora vence']);

  // --- A refusal over a button is one red box. ---
  const caja = [/background:#FAF7F2;border:1\.5px solid #C8A09D(?=" role="alert")/, 'background:#FFFDFA;border:1.5px solid #A04640'];
  for (const n of ['C24e-cerrar-cuenta-no-pudimos-cerrar', 'C25g-enviar-comentarios-no-pudimos-enviar']) corrige(`phone/${n}.dc.html`, caja);
  for (const n of ['C25e-enviar-comentarios-limite', 'C25h-enviar-comentarios-viendo-como-otra-persona']) corrige(`phone/${n}.dc.html`, [caja[0], 'background:#FFFDFA;border:1.5px solid #A04640;color:#A04640']);

  // --- Mis reservas. ---
  const dosEnlaces = [/(?<=justify-content:flex-end;gap:)8px(;[^>]*>)(<a [^>]*href="C06n-reprogramar-sin-elegir\.dc\.html">.*?<\/a>)/, (m, resto, enlace) => `20px${resto}${enlace}${cancelar}`];
  const reprogramar = cambia(cambia(cambia(enlaceDeFila, '70px', '58px', 'C05l'), /href="[^"]*"/, 'href="C06n-reprogramar-sin-elegir.dc.html"', 'C05l'), 'Salir de la lista de espera', 'Reprogramar', 'C05l');
  corrige('phone/C05i-mis-reservas-dentro-de-la-ventana.dc.html', [avisoRojo, ''], dosEnlaces, [/<a style="[^"]*" href="#" data-c="fila">(?:(?!<\/a>).)*>Hoy · 12:00<.*?<\/a>/, (fila) => `<div style="display:flex;flex-direction:column">${fila}${reprogramar}</div>`]);
  corrige('phone/C05g2-mis-reservas-aviso-clase-cambiada.dc.html', dosEnlaces);
  corrige('phone/C05q-mis-reservas-sin-conexion.dc.html', tarde);
  corrige('phone/C05-mis-reservas.dc.html', [/(?=<div style="display:flex;align-items:center;justify-content:flex-end;gap:8px;)/, limite]);
  corrige('phone/C05c2-cancelar-reserva-en-curso.dc.html', ['data-c="cerrar-hoja"', 'data-c="cerrar-hoja" aria-disabled="true"'], [/(?=<span [^>]*>Sí, cancelar reserva<)/, anillo]);
  for (const n of ['C05f-salir-de-la-lista', 'C05l-mis-reservas-solo-lista-de-espera', 'C05l2-mis-reservas-con-lista-de-espera', 'C05o2-mis-reservas-error-al-salir-de-la-lista']) corrige(`phone/${n}.dc.html`, ['margin:-8px 0 0 70px', 'margin:-8px 0 0 58px']);

  // --- Invitar: a free code is not an error, and the loading bars show on the card. ---
  corrige('phone/C16c-editar-codigo.dc.html', ['border:2px solid #A04640', 'border:2px solid #4A4A4A'], ['stroke="#A04640"', 'stroke="currentColor"'], [/<span style="color:#A04640;(?=[^>]*>Usa de 3 a 20)/, '<span style="']);
  corrige('phone/C16l-invita-cargando.dc.html', ['height:218px;border-radius:24px;background:#EFE1DD', 'height:218px;border-radius:24px;background:#DABDB8']);

  // --- Tablet: Reservar is the list of 392 with its rule, like 04T. ---
  for (const n of ['tablet/03T Reservar (Tablet).dc.html', 'tablet/03Tr-reservar-sin-limite.dc.html']) corrige(n,
    [/<div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;align-items:start"><div style="[^"]*">(<div [^>]*data-c="encabezado">.*?<\/div>)(<a [^>]*data-c="selector-de-lista">.*?<\/a>)/, (m, encabezado, sucursal) => `${encabezado}<div style="display:flex;align-items:center;flex-wrap:wrap;gap:12px">${sucursal}</div><div style="flex:1;display:grid;grid-template-columns:392px minmax(0,1fr);margin:0 -32px -132px;padding-bottom:132px;border-top:1px solid #DABDB8" data-c="lista-y-detalle"><div style="padding:24px;border-right:1px solid #DABDB8;display:flex;flex-direction:column;gap:12px;min-width:0">`],
    ['<div style="display:flex;flex-direction:column;gap:12px;min-width:0"><div style="height:66px"></div>', '<div style="padding:24px;display:flex;flex-direction:column;gap:12px;min-width:0">']);

  // --- Tablet: Inicio with promotions takes the greeting and button of 02T. ---
  const comoEn02T = [
    [/font-size:40px;font-weight:400;margin:6px 0 4px/, 'font-size:34px;font-weight:400;line-height:1.1;margin:10px 0 0'],
    [/(?<=font-size:)16px;font-weight:600(?=">Reservar una clase<)/, '19px;font-weight:700;line-height:1.2'],
  ];
  // Android's column of 720 already leaves 40 on each side; only the iPad has 32.
  const margenes = [
    ['left:40px;right:40px', 'left:32px;right:32px'],
    ['gap:40px;overflow-x:auto', 'gap:32px;overflow-x:auto'],
    ['margin:-8px -40px;padding:8px 40px;scroll-padding:0 40px', 'margin:-8px -32px;padding:8px 32px;scroll-padding:0 32px'],
  ];
  const proxima = [['· lun 30', '· hoy'], ['09:00 · Mat Pilates', '18:00 · Reformer Pilates'], ['Achumani · Daniela Ortiz', 'Achumani · Paola'], ['En 3 días', 'Hoy'], ['ill/cobra.png', 'ill/reformer.png']].reduce((s, [a, b]) => cambia(s, a, b, '02T'), tarjetaInicio);
  corrige('tablet/02Tp-inicio-con-promociones-android.dc.html', ...comoEn02T);
  corrige('tablet/02Tp2-inicio-con-promociones-ipad-horizontal.dc.html', ...comoEn02T, ...margenes, ['>Reservar una clase<', '>Reservar otra clase<'], [/<a href="#" style="[^"]*" data-c="tarjeta-principal">.*?<\/a>/, proxima]);

  // --- Single lines. ---
  corrige('tablet/01Tm-cambiar-correo.dc.html', [/<a [^>]*data-c="enlace"><span [^>]*>Ir atrás<\/span><\/a>/, '']);
  for (const n of ['phone/C06c-reprogramar-cargando', 'phone/C06d-reprogramar-error', 'tablet/06Td-reprogramar-error']) corrige(`${n}.dc.html`, ['11:00 – 11:50 · Daniela Ortiz', 'Daniela Ortiz · 50 min']);
  for (const n of ['phone/C05d6-historial-con-una-falta', 'phone/C05d7-historial-mes-solo-faltas', 'tablet/07T Historial de Clases (Tablet)']) corrige(`${n}.dc.html`, [/font-size:13px;line-height:1\.35(?=[^>]*>Las faltas también)/, 'font-size:14px;line-height:1.35']);
  for (const n of ['12Ti-congelar-plan', '12Ti2-pausar-plan-con-proximo-plan']) corrige(`tablet/${n}.dc.html`, [/<div style="[^"]*" data-c="aviso"><svg(?:(?!<\/svg>).)*<\/svg><span [^>]*><span [^>]*>Puedes pausar hasta 15 días, una vez por plan\.<\/span><\/span><\/div>/, '']);
  for (const n of ['18T Perfil (Tablet)', '18Tu-perfil-el-estudio', '18Tw-perfil-en-pausa']) corrige(`tablet/${n}.dc.html`, ['>+591 62300013<', '>🇧🇴 +591 62300013<']);

  // --- Tablet: a sheet is centred, 540 wide and has no handle (340a). ---
  for (const n of [...variantes('08Tm3-elige-tu-plan-agrega-tu-celular'), ...variantes('08Tm4-elige-tu-plan-permiso-notificaciones')]) corrige(n,
    [/left:0;right:0;bottom:0;border-radius:28px 28px 0 0;background:#FFFDFA;padding:12px 16px 34px(?=[^>]*data-c="hoja")/, 'left:calc(50% - 270px);width:540px;top:50%;transform:translateY(-50%);border-radius:28px;background:#FFFDFA;padding:16px 24px 24px'],
    ['<span style="width:36px;height:5px;border-radius:3px;background:#D8C9BB;align-self:center;margin-bottom:4px"></span>', '']);

  // --- Tablet: 19Tp has the heading and the column of 19T. ---
  for (const n of variantes('19Tp-notificaciones-empezo-la-preventa')) corrige(n,
    [/132px;display:flex;flex-direction:column;gap:10px"><div style="align-self:center;width:720px;max-width:100%;display:flex;flex-direction:column;gap:10px" data-c="columna"><div style="display:flex;flex-direction:column;gap:8px" data-c="encabezado"><div style="display:flex;align-items:center;justify-content:space-between;gap:8px"><a style="([^"]*)"([^>]*>.*?<\/a>)(<a [^>]*data-c="boton">.*?<\/a>)<\/div>(<h1 .*?<\/h1>)<\/div>/, (m, estilo, volver, boton, h1) => `132px;display:flex;flex-direction:column;gap:14px"><div style="display:flex;flex-direction:column;gap:8px" data-c="encabezado"><a style="${estilo.replace('min-height:44px;', 'min-height:44px;align-self:flex-start;')}"${volver}<div style="display:flex;align-items:flex-end;justify-content:space-between;gap:16px">${h1}${boton}</div></div><div style="align-self:center;width:640px;max-width:100%;display:flex;flex-direction:column;gap:12px" data-c="columna">`]);

  // --- 352: waiting is not an error, so the notice's clock and words are Plomo. ---
  for (const n of ['C01b2g-registrate-demasiadas-solicitudes', 'C01b2h-registrate-demasiadas-solicitudes-final', 'C01m4-cambiar-correo-demasiadas-solicitudes', 'C20l-recuperar-limite']) corrige(`phone/${n}.dc.html`, ['stroke="#A04640"', 'stroke="currentColor"'], [/<span style="color:#A04640;(?=[^>]*>Demasiadas solicitudes)/, '<span style="']);

  // --- New: «Marcar leídas» was refused, over the unchanged list. ---
  const noSeMarcaron = cambia(avisoRojo, 'Ya no se puede cancelar: falta menos que la ventana de cancelación.', 'No pudimos marcarlas como leídas.', 'C05i');
  const nuevo = (from, to, title) => guarda(to, [[/<title>[^<]*<\/title>/, `<title>${title}</title>`], [/(?=<div style="[^"]*"><h2 [^>]*>Nuevas · )/, noSeMarcaron]].reduce((s, [a, b]) => cambia(s, a, b, from), lee(from)));
  nuevo('phone/C19-notificaciones.dc.html', 'phone/C19l-notificaciones-no-se-marcaron.dc.html', 'C19l · Notificaciones · no se pudieron marcar como leídas');
  nuevo('tablet/19T Notificaciones (Tablet).dc.html', 'tablet/19Tl-notificaciones-no-se-marcaron.dc.html', '19Tl · Notificaciones · no se pudieron marcar como leídas');

  for (const n of RETIRADOS) fs.unlinkSync(path.join(dir, n));
  return files;
};

// The list of the canvas in design/client: without the retired boards and with the new titles.
const lienzo = (design) => {
  const file = path.join(design, 'client/phone/canvas.json');
  const lista = JSON.parse(fs.readFileSync(file, 'utf8'));
  for (const n of RETIRADOS) delete lista.boards[path.basename(n)];
  const quedan = (x) => !RETIRADOS.some((n) => path.basename(n) === x);
  for (const [k, v] of Object.entries(lista)) if (Array.isArray(v)) lista[k] = v.filter(quedan);
  for (const [n, title] of Object.entries(TITULOS)) lista.boards[path.basename(n)].title = title;
  return `${JSON.stringify(lista, null, 1)}\n`;
};
module.exports = { corregir, lienzo, RETIRADOS };
