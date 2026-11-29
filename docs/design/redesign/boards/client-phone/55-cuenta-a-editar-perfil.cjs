// «Editar perfil» (apps/client-mobile/src/profile: edit-profile-screen.tsx, profile-photo-section.tsx, email-change-section.tsx;
// packages/mobile-core/src/ui/phone-field.tsx, country-picker.tsx, form-error-summary.tsx; packages/phone-number): the form, its
// loading and failure, the field errors as the code raises them, the photo (new, failed upload, failed removal), the pending
// email change and the country sheet.
// Field errors: the name only when it is empty; the email only when it is not an address; the phone only when it was changed
// (a stored number left untouched goes back as it was), empty or not a mobile of the chosen country. The summary counts the
// marked fields, so a wrong value also reads «Falta 1 dato para guardar».
// The old C22b packed the field errors and the pending email change: they are two states, so two boards (C22b, C22p).
const K = require('./55-cuenta-0-piezas.cjs');
const { L, P, S, C, RADIO, h, tx, icon, editar, tarea, cargando, boneCampos, errorCarga } = K;

const board = K.board('Cuenta · editar perfil');
const PHONE_REQUIRED = 'Escribe tu celular. Lo necesitamos para escribirte por WhatsApp.';

// Loading and failure under the real header (LoadingState «Cargando perfil», QueryFailure).
const carga = tarea({ title: 'Editar perfil', body: cargando('Cargando perfil', [P.card([S.bone(96, 96, 48), S.bone(200, 16)], 'display:flex;flex-direction:column;align-items:center;gap:16px;padding:20px 16px'), boneCampos(3), S.bone('100%', 52, RADIO.boton)]) });
const falla = tarea({ title: 'Editar perfil', body: errorCarga('No pudimos cargar tu perfil.') });

// «Elige el país» (CountryPicker, iPhone): the chosen country first, «Frecuentes», then «Todos los países».
const pais = (flag, name, dial, sel) => h('a', { style: `display:flex;align-items:center;gap:12px;min-height:48px;padding:0 12px;border-radius:${RADIO.celda}px;text-decoration:none;${sel ? `background:${C.r600};color:${C.blanco}` : `color:${C.r600}`}`, href: L.editar, 'data-sel': sel ? '1' : undefined, 'aria-label': `${name}, +${dial}` },
  tx('destacado', flag), tx('cuerpo', name, 'flex:1;min-width:0'), tx('cuerpo', `+${dial}`), sel && icon('check', 18));
const grupo = (text) => tx('etiqueta', text, 'padding:10px 12px 2px');
const paises = S.sheet({ body: [h('div', 'display:flex;align-items:center;justify-content:space-between;gap:12px', tx('titulo-bloque', 'Elige el país'), P.link('Cancelar', { href: L.editar })),
  h('label', { style: 'display:flex', 'data-c': 'campo', 'aria-label': 'Buscar país o código' }, h('span', `flex:1;display:flex;align-items:center;gap:10px;min-height:52px;padding:0 14px;box-sizing:border-box;border-radius:${RADIO.celda}px;background:${C.blanco};border:1px solid ${C.r400}`, icon('search', 18), tx('cuerpo', 'Buscar país o código', 'font-style:italic'))),
  h('div', 'display:flex;flex-direction:column;gap:2px;margin:0 -12px', pais('🇧🇴', 'Bolivia', '591', true), grupo('Frecuentes'), pais('🇦🇷', 'Argentina', '54'), pais('🇧🇷', 'Brasil', '55'), pais('🇨🇱', 'Chile', '56'), pais('🇵🇪', 'Perú', '51'), pais('🇵🇾', 'Paraguay', '595'),
    grupo('Todos los países'), pais('🇦🇫', 'Afganistán', '93'), pais('🇦🇱', 'Albania', '355'), pais('🇩🇪', 'Alemania', '49'))] });

const FOTO = { photo: true };
const PEND = 198;
module.exports = [
  board(L.editar, 'C22 · Editar perfil', editar()),
  board('C22a-editar-perfil-cargando.dc.html', 'C22a · Editar perfil · cargando', carga, ['CP-D-45']),
  board('C22a2-editar-perfil-error.dc.html', 'C22a2 · Editar perfil · no pudimos cargar tu perfil', falla, ['CP-D-46']),
  board('C22b-editar-perfil-errores-y-correo.dc.html', 'C22b · Editar perfil · faltan el nombre y el celular', editar({ v: { name: '', phone: '' }, e: { name: 'Escribe tu nombre.', phone: PHONE_REQUIRED }, labels: ['Nombre', 'Celular'] }), ['CP-D-47']),
  board('C22b2-editar-perfil-correo-no-valido.dc.html', 'C22b2 · Editar perfil · correo no válido', editar({ v: { email: 'gilian@ejemplo' }, e: { email: 'Escribe un correo válido.' }, labels: ['Correo electrónico'] }), ['CP-D-47']),
  board('C22b3-editar-perfil-celular-no-valido.dc.html', 'C22b3 · Editar perfil · el celular no es de Bolivia', editar({ v: { phone: '22300013' }, e: { phone: 'Ese número no parece un celular de Bolivia.' }, labels: ['Celular'] }), ['CP-D-47']),
  board('C22c-editar-perfil-foto-nueva.dc.html', 'C22c · Editar perfil · foto nueva al instante, subiendo', editar({ photo: { photo: true, uploading: true } })),
  board('C22d-editar-perfil-foto-no-subio.dc.html', 'C22d · Editar perfil · la foto no se subió', editar({ photo: { photo: true, failed: 'subir' } })),
  board('C22f-editar-perfil-no-pudimos-quitar-la-foto.dc.html', 'C22f · Editar perfil · no pudimos quitar la foto', editar({ photo: { ...FOTO, failed: 'quitar' } }), ['CP-D-51']),
  board('C22g-editar-perfil-no-pudimos-guardar.dc.html', 'C22g · Editar perfil · no pudimos guardar los cambios', editar({ photo: FOTO, failed: true }), ['CP-D-48']),
  board('C22p-editar-perfil-correo-pendiente.dc.html', 'C22p · Editar perfil · cambio de correo pendiente', editar({ photo: FOTO, pending: null, scroll: PEND })),
  board('C22p2-editar-perfil-correo-reenviado.dc.html', 'C22p2 · Editar perfil · correo pendiente, enlace reenviado', editar({ photo: FOTO, pending: 'Te enviamos otro enlace.', scroll: PEND }), ['CP-D-49']),
  board('C22p3-editar-perfil-no-pudimos-reenviar.dc.html', 'C22p3 · Editar perfil · correo pendiente, no pudimos reenviar', editar({ photo: FOTO, pending: 'No pudimos reenviar el correo. Inténtalo de nuevo.', scroll: PEND }), ['CP-D-50']),
  board('C22p4-editar-perfil-no-pudimos-cancelar-el-cambio.dc.html', 'C22p4 · Editar perfil · correo pendiente, no pudimos cancelar el cambio', editar({ photo: FOTO, pending: 'No pudimos cancelar el cambio. Inténtalo de nuevo.', scroll: PEND }), ['CP-D-50']),
  board(L.pais, 'C22k · Editar perfil · hoja «Elige el país»', editar({ over: paises }), ['CP-D-52']),
];
