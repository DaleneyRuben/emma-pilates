// Sheets and brief notices over Inicio: the phone prompt (packages/mobile-core/src/account/phone-prompt-sheet.tsx), the fingerprint
// offer and its confirmation (packages/mobile-core/src/ui/biometric-offer-sheet.tsx, auth/biometric-copy.ts), and the recovery screen.
const K = require('./15-inicio-0-piezas.cjs');
const { P, S, home, withPlan, phoneField, inlineError, screen, tabs } = K;
const board = K.board('Inicio · hojas y avisos breves');

// --- Hoja de celular ----------------------------------------------------
const reason = 'El estudio te escribe por WhatsApp si cambia una clase o hay un aviso de tu plan.';
const phoneSheet = (o = {}) => home(withPlan(), { over: S.sheet({ icon: 'phone', title: o.review ? 'Revisa tu celular' : 'Agrega tu celular', text: o.review ? `El número que tenemos no es un celular válido. ${reason}` : reason,
  body: [phoneField({ value: o.value, error: o.error }), o.failed && inlineError('No pudimos guardar tu celular. Inténtalo de nuevo.')], actions: [P.btn('Guardar'), P.link('Ahora no', { href: K.L.inicio })] }) });

// --- Huella -------------------------------------------------------------
const huella = home(withPlan(), { over: S.sheet({ icon: 'huella', title: '¿Entrar con tu huella?', center: true, actions: [P.btn('Usar mi huella', { icon: 'huella' }), P.link('Ahora no', { href: K.L.inicio })] }) });
const toast = (text) => home(withPlan(), { over: S.toast(text, { bottom: 104 }) });

// --- Recuperación -------------------------------------------------------
// recovery-screen.tsx draws no header: the title of the state is the only heading, centred on the screen.
const recuperacion = screen({ tabs, on: 0, body: [K.h('div', 'flex:1;display:flex;flex-direction:column;justify-content:center', S.error({ icon: 'alert', title: 'Algo salió mal', text: 'No pudimos mostrar esta pantalla. Inténtalo de nuevo; si vuelve a pasar, cierra la app y ábrela otra vez.', retry: 'Reintentar', retryKind: 'solid' }))] }).replace('data-c="pantalla"', 'data-c="pantalla" data-sin-encabezado="1"');

module.exports = [
  board('C02h-inicio-agrega-tu-celular.dc.html', 'C02h · Inicio · hoja «Agrega tu celular»', phoneSheet()),
  board('C02h2-inicio-revisa-tu-celular.dc.html', 'C02h2 · Inicio · hoja «Revisa tu celular» · el número guardado no es un celular', phoneSheet({ review: true, value: '2441234', error: 'Ese número no parece un celular de Bolivia.' }), ['CP-A-37', 'CP-A-38']),
  board('C02h3-inicio-celular-error-al-guardar.dc.html', 'C02h3 · Inicio · hoja «Agrega tu celular» · no se pudo guardar', phoneSheet({ value: '62300013', failed: true }), ['CP-A-38']),
  board('C02h4-inicio-celular-guardado.dc.html', 'C02h4 · Inicio · aviso «Celular guardado»', toast('Celular guardado'), ['CP-A-39']),
  board('C02k-inicio-oferta-de-huella.dc.html', 'C02k · Inicio · hoja que ofrece la huella (Android)', huella, ['CP-A-6']),
  board('C02l-inicio-biometria-activada.dc.html', 'C02l · Inicio · aviso «entras con Face ID» (en Android dice «con tu huella»)', toast('Listo: la próxima vez entras con Face ID.'), ['CP-A-7']),
  board('C02z-recuperacion-algo-salio-mal.dc.html', 'C02z · Cualquier pestaña · «Algo salió mal»', recuperacion, ['CP-A-45']),
];
