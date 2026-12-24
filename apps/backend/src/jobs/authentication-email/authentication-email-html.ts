import { publicLogo } from '../../config/public-logo';

// 3B (owner, 2026-12-24): the emails in the look of the apps, built with
// tables and inline styles, as mail programs ask.
export type AuthenticationEmailContent = {
  title: string;
  intro: string;
  action: { label: string; link: string } | null;
  after: readonly string[];
  signature: string;
};

const serif = "font-family:Georgia,'Times New Roman',serif;";
const sans = 'font-family:Helvetica,Arial,sans-serif;';

const light = {
  page: '#FFFDFA',
  text: '#4A4A4A',
  accent: '#93615D',
  // The bare link, small on Rosa 100: the accent alone falls under 4.5:1 there.
  link: '#6A4643',
  footer: '#EFE1DD',
};

// For the programs that let an email bring its own dark colours. The others
// keep the light ones or change them their own way.
const darkStyle =
  '<style>:root{color-scheme:light dark;supported-color-schemes:light dark}' +
  '@media (prefers-color-scheme:dark){' +
  '.page{background:#1F1C1B!important}' +
  '.text{color:#E6E1DE!important}' +
  '.accent{color:#D9ABA6!important}' +
  '.footer{background:#352A28!important}' +
  '}</style>';

const table =
  '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"';

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

// A long address breaks instead of widening the email.
const breakAnywhere = 'overflow-wrap:anywhere;word-break:break-word;';

// Classic Outlook for Windows ignores a maximum width.
const outlookOpen =
  '<!--[if mso]><table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->';
const outlookClose = '<!--[if mso]></td></tr></table><![endif]-->';

const paragraph = (
  html: string,
  size: 14 | 16,
  below: number,
  extra = '',
): string =>
  `<p class="text" style="${extra}margin:0 0 ${below}px;${sans}font-size:${size}px;line-height:1.55;color:${light.text};text-align:center;">${html}</p>`;

const row = (html: string, padding: string): string =>
  `<tr><td align="center" style="padding:${padding};">${html}</td></tr>`;

const footerRow = (html: string, padding: string): string =>
  `<tr><td class="footer" align="center" bgcolor="${light.footer}" style="padding:${padding};">${paragraph(html, 14, 0)}</td></tr>`;

// With the images blocked, the name shows in the logo's place.
const logo = `<img src="${publicLogo.url}" width="${publicLogo.width}" height="${publicLogo.height}" alt="${publicLogo.alt}" class="accent" style="display:block;border:0;${serif}font-size:26px;line-height:1.2;color:${light.accent};text-align:center;">`;

const button = ({ label, link }: { label: string; link: string }): string =>
  `${table} style="margin:8px 0 24px;"><tr><td align="center" bgcolor="${light.accent}" style="border-radius:26px;mso-padding-alt:17px 20px;">` +
  `<a href="${link}" style="display:block;padding:17px 20px;${sans}font-size:18px;font-weight:700;line-height:1.2;color:#FFFFFF;text-decoration:none;">${escapeHtml(label)}</a></td></tr></table>`;

const bareLink = (link: string): string =>
  `Si el botón no funciona, copia este enlace en tu navegador:<br><a class="accent" href="${link}" style="color:${light.link};text-decoration:none;word-break:break-all;">${link}</a>`;

export const authenticationEmailHtml = ({
  title,
  intro,
  action,
  after,
  signature,
}: AuthenticationEmailContent): string => {
  const body =
    `<h1 class="text" style="margin:0 0 20px;${serif}font-weight:400;font-size:28px;line-height:1.2;color:${light.text};text-align:center;text-wrap:balance;">${escapeHtml(title)}</h1>` +
    paragraph('Hola,', 16, 8) +
    paragraph(escapeHtml(intro), 16, 22, breakAnywhere) +
    (action === null ? '' : button(action)) +
    after
      .map((line, index) =>
        paragraph(escapeHtml(line), 16, index === after.length - 1 ? 0 : 16),
      )
      .join('');

  return (
    '<!doctype html><html lang="es"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width">' +
    '<meta name="color-scheme" content="light dark">' +
    '<meta name="supported-color-schemes" content="light dark">' +
    `${darkStyle}</head>` +
    `<body class="page" style="margin:0;padding:0;background:${light.page};">` +
    `${table} class="page" bgcolor="${light.page}" style="background:${light.page};border-collapse:separate"><tr><td align="center">` +
    outlookOpen +
    `${table} style="max-width:560px;border-collapse:separate">` +
    row(logo, '20px 24px 8px') +
    row(body, '10px 28px 28px') +
    (action === null ? '' : footerRow(bareLink(action.link), '20px 28px 0')) +
    footerRow(escapeHtml(signature), '18px 28px 28px') +
    `</table>${outlookClose}</td></tr></table></body></html>`
  );
};
