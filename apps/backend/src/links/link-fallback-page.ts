import { publicLogo } from '../config/public-logo';
import type { AuthenticationLinkIdentityKind } from '../jobs/authentication-email/process-authentication-email';

// ADR-0095: a link opened where no app claims it. The page only explains
// and points onward; it never uses the token, so a mail scanner's prefetch
// cannot spend a single-use link. Palette and fonts follow the emails (3B,
// owner, 2026-12-24).
export type LinkFallbackInput = {
  identityKind: AuthenticationLinkIdentityKind;
  purpose: string;
  token: string | null;
  adminWebOrigin: string;
};

const actions: Record<
  AuthenticationLinkIdentityKind,
  Readonly<Record<string, string>>
> = {
  client: {
    'verify-email': 'confirmar tu correo',
    'activate-account': 'activar tu cuenta',
    'recover-password': 'crear tu contraseña nueva',
    'confirm-email-change': 'confirmar tu correo nuevo',
  },
  staff: {
    'activate-account': 'activar tu cuenta',
    'recover-password': 'crear tu contraseña nueva',
    // FIX-039: the email change the studio asked for.
    'confirm-email-change': 'confirmar tu correo nuevo',
  },
};

const apps: Record<
  AuthenticationLinkIdentityKind,
  { name: string; packageName: string; appStoreId: string }
> = {
  client: {
    name: 'Emma Pilates',
    packageName: 'com.emmapilates.client',
    appStoreId: '6838534444',
  },
  staff: {
    name: 'Emma Pilates Staff',
    packageName: 'com.emmapilates.staff',
    appStoreId: '6838534425',
  },
};

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const serif = "font-family:Georgia,'Times New Roman',serif;";
const sans = 'font-family:Helvetica,Arial,sans-serif;';

const logo = `<img src="${publicLogo.url}" width="${publicLogo.width}" height="${publicLogo.height}" alt="${publicLogo.alt}" style="display:block;margin:0 auto 14px;${serif}font-size:26px;line-height:1.2;color:#93615D;text-align:center">`;

const paragraph = (text: string, below: 16 | 32): string =>
  `<p style="margin:0 0 ${below}px;${sans}font-size:17px;line-height:1.55;color:#4A4A4A;text-align:center;text-wrap:balance">${escapeHtml(text)}</p>`;

const button = (href: string, label: string): string =>
  `<p style="margin:0 0 12px"><a href="${escapeHtml(href)}" style="display:block;box-sizing:border-box;padding:16px 20px;border-radius:26px;border:1.5px solid #93615D;${sans}font-size:17px;font-weight:700;line-height:1.2;color:#93615D;text-align:center;text-decoration:none">${escapeHtml(label)}</a></p>`;

export const renderLinkFallbackPage = (
  input: LinkFallbackInput,
): string | null => {
  const action = actions[input.identityKind][input.purpose];

  if (action === undefined) {
    return null;
  }

  const app = apps[input.identityKind];
  // Administrators usually work on a computer, where the admin web's
  // create-password page already completes activation and recovery, and
  // its confirm-email page an email change (FIX-039).
  const browserPage =
    input.purpose === 'confirm-email-change'
      ? 'confirmar-correo'
      : 'crear-contrasena';
  const browser =
    input.identityKind === 'staff' && input.token !== null
      ? '<div style="margin-top:28px;padding-top:26px;border-top:1px solid #DABDB8">' +
        paragraph('¿Estás en la computadora? También puedes seguir aquí:', 16) +
        button(
          `${input.adminWebOrigin}/${browserPage}?token=${encodeURIComponent(input.token)}`,
          'Continuar en el navegador',
        ) +
        '</div>'
      : '';

  return (
    `<!doctype html><html lang="es"><head><meta charset="utf-8">` +
    `<meta name="viewport" content="width=device-width,initial-scale=1">` +
    `<title>Abre la app ${escapeHtml(app.name)}</title></head>` +
    `<body style="margin:0;background:#FFFDFA">` +
    `<main style="max-width:440px;margin:0 auto;padding:22px 24px 36px">` +
    logo +
    `<h1 style="margin:0 0 18px;${serif}font-weight:400;font-size:32px;line-height:1.2;color:#4A4A4A;text-align:center;text-wrap:balance;letter-spacing:0">Abre este enlace en la app</h1>` +
    paragraph(
      `Para ${action}, abre este enlace desde el teléfono donde tienes instalada la app ${app.name}.`,
      32,
    ) +
    paragraph('Si todavía no tienes la app, descárgala:', 16) +
    button(
      `https://play.google.com/store/apps/details?id=${app.packageName}`,
      'Descargar en Google Play',
    ) +
    button(
      `https://apps.apple.com/app/id${app.appStoreId}`,
      'Descargar en App Store',
    ) +
    browser +
    `<p style="margin:32px 0 0;${sans}font-size:14px;color:#4A4A4A;text-align:center">Emma Pilates Studio</p>` +
    `</main></body></html>`
  );
};
