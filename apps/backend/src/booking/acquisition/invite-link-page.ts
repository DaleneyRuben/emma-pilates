// Walkthrough n.º 13 (CW01, CW01b, CW01c): the link a Client shares,
// links.emmapilatesstudio.com/client/invite/CODE. With the app installed the
// system opens the app instead (the Client app claims /client/invite/*).
// Android goes straight to Google Play with the code as the install
// referrer; an iPhone gets one button that copies the code and opens the App
// Store; anything else gets both stores. Colours and fonts are the boards'.

export type InviteLinkInput = {
  userAgent: string;
  /** Null when nobody holds the code: the link still leads to the stores. */
  invite: {
    code: string;
    holderFirstName: string;
    /**
     * The code opens a Guest Pass: a Client's with a paid Plan in force. A
     * Trainer's code, or an inactive one, still carries the code (#26, #22).
     */
    freeClass: boolean;
  } | null;
};

export type InviteLinkDestination =
  { kind: 'redirect'; location: string } | { kind: 'page'; html: string };

const packageName = 'com.emmapilates.client';
const appStoreUrl = 'https://apps.apple.com/app/id6838534444';
const playUrl = `https://play.google.com/store/apps/details?id=${packageName}`;
// Served by the public site (apps/public-site), 1200 × 630, with the logo inside
// the middle square, which is all WhatsApp shows. Chats keep an image by its
// address: raise the number when the file changes.
const previewImage = 'https://app.emmapilatesstudio.com/compartir.png?v=2';
// The title is in Oranienbaum, the code in Crimson Pro, the rest in Fira Sans.
const fontsUrl =
  'https://fonts.googleapis.com/css2?family=Crimson+Pro:wght@600&family=Fira+Sans:wght@600;700&family=Oranienbaum&display=swap';

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const appleIcon = (color: string): string =>
  `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 7c1-2 3-3 4-3 0 2-1 3-2.5 3.5M8 8c2 0 3 1 4 1s2-1 4-1c1.5 0 3 1 3.5 2.5-2 1-2.5 4 0 5.5-.8 2-2.3 4-3.8 4-1.2 0-1.7-.7-3.2-.7s-2 .7-3.2.7C6.3 20 4 16.5 4 13c0-3 2-5 4-5z"/></svg>`;
const playIcon = (color: string): string =>
  `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4l14 8-14 8z"/></svg>`;

// CW01's one button is solid; CW01c's two stores are outline (kit `boton`).
const buttonStyles = {
  outline: {
    background: '#FFFDFA',
    ink: '#4A4A4A',
    border: '#4A4A4A',
    label: 'font-size:16px;font-weight:600;',
  },
  solid: {
    background: '#93615D',
    ink: '#FFFFFF',
    border: '#93615D',
    label: 'font-size:19px;font-weight:700;',
  },
} as const;

const button = (
  variant: keyof typeof buttonStyles,
  href: string,
  icon: (color: string) => string,
  label: string,
  id = '',
): string => {
  const { background, ink, border, label: type } = buttonStyles[variant];
  return `<a ${id === '' ? '' : `id="${id}" `}href="${escapeHtml(href)}" style="flex:1;display:flex;align-items:center;justify-content:center;gap:8px;min-height:52px;padding:0 16px;border-radius:18px;background:${background};color:${ink};border:1.5px solid ${border};box-sizing:border-box;${type}line-height:1.2;text-decoration:none;">${icon(ink)}${escapeHtml(label)}</a>`;
};

// Copy first, then open the store; a failed copy still opens it.
const copyThenOpen = (code: string): string =>
  `<script>document.getElementById('copy-and-open').addEventListener('click',function(e){e.preventDefault();var go=function(){location.href=${JSON.stringify(appStoreUrl)};};try{navigator.clipboard.writeText(${JSON.stringify(code)}).then(go,go);}catch(_){go();}});</script>`;

const bodyStyle =
  'margin:0;min-height:100vh;background-color:#FAF7F2;background-repeat:no-repeat;' +
  'background-image:radial-gradient(112% 38% at 100% 0,rgba(218,189,184,.95),rgba(218,189,184,0) 72%),radial-gradient(112% 37.4% at 0 100%,rgba(216,201,187,.75),rgba(216,201,187,0) 70%);' +
  "color:#4A4A4A;font-family:'Fira Sans',Helvetica,Arial,sans-serif;";
const brand =
  '<span style="align-self:flex-start;display:inline-flex;align-items:center;height:26px;padding:0 11px;border-radius:999px;background:#FFFDFA;font-size:14px;font-weight:600;line-height:1.2;letter-spacing:.12em;">EMMA PILATES STUDIO</span>';
const heading = (title: string): string =>
  `<h1 style="margin:0;font-family:Oranienbaum,Georgia,serif;font-size:34px;font-weight:400;line-height:1.1;letter-spacing:-.01em;">${escapeHtml(title)}</h1>`;
const buttonRow = (buttons: string): string =>
  `<div style="display:flex;gap:12px;flex-wrap:wrap;">${buttons}</div>`;

// CW01: on a phone the brand pill and the title sit on the ground, no band.
const phoneBody = (title: string, code: string, buttons: string): string =>
  `</head><body style="${bodyStyle}">` +
  `<main style="box-sizing:border-box;padding:62px 16px 34px;display:flex;flex-direction:column;gap:14px;">` +
  `${brand}${heading(title)}${code}${buttonRow(buttons)}</main>`;

// CW01c: on a computer a block of 520, plus its 16 at each side, sits in the
// middle of the window.
const computerBody = (title: string, code: string, buttons: string): string =>
  `</head><body style="${bodyStyle}display:flex;align-items:center;justify-content:center;">` +
  `<main style="box-sizing:border-box;width:100%;max-width:552px;padding:40px 16px;display:flex;flex-direction:column;gap:20px;">` +
  `${brand}${heading(title)}${code}${buttonRow(buttons)}</main>`;

// Follow-up 344p: the size of a code of up to 20 characters, when it fits.
const codeSize = (code: string): number =>
  code.length <= 16 ? 34 : code.length <= 18 ? 30 : 28;

// Letters differ in width as phones do, so a code that does not fit its card is
// written smaller until it does: letters do not always shrink in proportion.
// Again when the font arrives or she turns the phone.
const fitCode =
  `<script>(function(){var code=document.getElementById('invite-code'),size=parseFloat(code.style.fontSize);` +
  `var fit=function(){var now=size;code.style.fontSize=now+'px';` +
  `while(code.scrollWidth>code.clientWidth&&now>10){now-=.5;code.style.fontSize=now+'px';}};` +
  `fit();addEventListener('resize',fit);` +
  `if(document.fonts){document.fonts.ready.then(fit);document.fonts.addEventListener('loadingdone',fit);}})();</script>`;

const render = (input: InviteLinkInput, iphone: boolean): string => {
  const noFreeClass = input.invite?.freeClass === false;
  const title =
    input.invite === null
      ? 'Tu primera clase en Emma Pilates Studio'
      : noFreeClass
        ? `${input.invite.holderFirstName} te invita a Emma Pilates Studio`
        : `${input.invite.holderFirstName} te regala tu primera clase`;
  // The preview a chat draws stays there for good, and the host's month may be
  // used by the time it is opened: it never promises the class (R22).
  const preview =
    input.invite === null
      ? { title, description: 'Descarga la app de Emma Pilates Studio.' }
      : {
          title: `${input.invite.holderFirstName} te invita a Emma Pilates Studio`,
          description: `Usa su código ${input.invite.code} al crear tu cuenta.`,
        };
  const code =
    input.invite === null
      ? ''
      : `<div style="background:#DABDB8;color:#6A4643;border-radius:24px;padding:20px;display:flex;flex-direction:column;gap:8px;"><span style="font-size:14px;font-weight:600;line-height:1.2;letter-spacing:.12em;text-transform:uppercase;">SU CÓDIGO</span><span id="invite-code" style="font-family:'Crimson Pro',Georgia,serif;font-size:${codeSize(input.invite.code)}px;font-weight:600;line-height:1.1;white-space:nowrap;">${escapeHtml(input.invite.code)}</span></div>`;
  const buttons = iphone
    ? button(
        'solid',
        appStoreUrl,
        appleIcon,
        input.invite === null
          ? 'Abrir App Store'
          : 'Copiar código y abrir App Store',
        input.invite === null ? '' : 'copy-and-open',
      )
    : `${button('outline', appStoreUrl, appleIcon, 'App Store')}${button('outline', playUrl, playIcon, 'Google Play')}`;
  return (
    `<!doctype html><html lang="es"><head><meta charset="utf-8">` +
    `<meta name="viewport" content="width=device-width,initial-scale=1">` +
    `<title>${escapeHtml(title)}</title>` +
    `<meta property="og:title" content="${escapeHtml(preview.title)}">` +
    `<meta property="og:description" content="${escapeHtml(preview.description)}">` +
    `<meta property="og:site_name" content="Emma Pilates Studio">` +
    `<meta property="og:type" content="website">` +
    `<meta property="og:image" content="${previewImage}">` +
    `<link rel="preconnect" href="https://fonts.googleapis.com">` +
    `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>` +
    `<link rel="stylesheet" href="${fontsUrl}">` +
    (iphone
      ? phoneBody(title, code, buttons)
      : computerBody(title, code, buttons)) +
    (input.invite === null ? '' : fitCode) +
    (iphone && input.invite !== null ? copyThenOpen(input.invite.code) : '') +
    `</body></html>`
  );
};

export const inviteLinkDestination = (
  input: InviteLinkInput,
): InviteLinkDestination => {
  if (/Android/i.test(input.userAgent)) {
    return {
      kind: 'redirect',
      location:
        input.invite === null
          ? playUrl
          : `${playUrl}&referrer=${encodeURIComponent(`invite_code=${input.invite.code}`)}`,
    };
  }
  const iphone = /iPhone|iPad|iPod/i.test(input.userAgent);
  return { kind: 'page', html: render(input, iphone) };
};
