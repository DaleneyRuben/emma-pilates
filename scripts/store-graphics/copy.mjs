// What each Staff store image says, in store order. The Emma Pilates (client)
// graphics moved to the Brand Book look on 2026-12-18 and are made by
// brand-book.mjs, which holds their copy.
//
// What each store image says, per app, in store order. Literal Spanish and
// never a price or the launch discount: the offer is temporary (owner,
// 2026-11-03). A shot's `file` names its raw capture in raw/<app>/<device>/.
// Screenshots carry a label and a title only (owner, 2026-11-21). The Play
// feature graphic and the App Store header (`brand`) carry only the studio's
// wordmark, no tagline; the Staff app adds «Equipo» (owner, 2026-11-25). The
// graphics do not show the app icons.
export const apps = {
  staff: {
    brand: { logo: "apps/admin-web/public/emma-logo.png", label: "Equipo" },
    shots: [
      { file: "1-agenda", eyebrow: "Agenda", title: "Tu agenda de clases, día por día" },
      { file: "2-asistentes", eyebrow: "Asistencia", title: "Marca la asistencia en un toque" },
      { file: "3-buscar", eyebrow: "Recepción", title: "Encuentra a cada clienta en segundos" },
      { file: "4-clienta", eyebrow: "Clientas", title: "Reserva y registra pagos desde recepción" },
      { file: "5-codigo", eyebrow: "Tu código", title: "Tu código, para tus alumnas" },
    ],
  },
};
