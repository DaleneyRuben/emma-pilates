// What the scripts of follow-up 362 share: the pieces of a screen, and how a board is read, framed and written.
const fs = require('fs');
const path = require('path');

const dir = process.argv[2] || path.join(__dirname, '../../../../design');
const [PHONE, TABLET] = ['client/phone', 'client/tablet'];
const read = (d, id) => fs.readFileSync(path.join(dir, d, `${id}.dc.html`), 'utf8');
const once = (s, re, from) => {
  const all = [...s.matchAll(new RegExp(re.source, 'g'))];
  if (all.length !== 1) throw new Error(`${from} has ${all.length} times ${re}`);
  return all[0];
};

const n = (x) => +x.toFixed(2);
const [FIRA, CRIMSON, TITLE] = ["'Fira Sans',sans-serif", "'Crimson Pro',serif", 'Oranienbaum,serif'];
const type = (size, weight = 400, line = 1.4, family = FIRA) => `font-family:${family};font-size:${n(size)}px;font-weight:${weight};line-height:${line}`;
const svg = (d, size, width = 1.7) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0;display:block">${d}</svg>`;
const I = {
  back: '<path d="M15 5l-7 7 7 7"/>',
  next: '<path d="M9 5l7 7-7 7"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  ok: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
  clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>',
  alert: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500v5.500M12 16v.1"/>',
  save: '<path d="M12 4v11M7.500 10.500L12 15l4.500-4.500M5 19.500h14"/>',
  send: '<path d="M12 16V5M8 9l4-4 4 4M5 19h14"/>',
  zoom: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
  paper: '<rect x="5.500" y="3.500" width="13" height="17" rx="2.500"/><path d="M9 8.500h6M9 12h6M9 15.500h3.500"/>',
  mail: '<rect x="3.500" y="5.500" width="17" height="13" rx="2.500"/><path d="M4 7.500l8 6 8-6"/>',
  pencil: '<path d="M4.500 19.500l1-4L16 5a2.100 2.100 0 0 1 3 3L8.500 18.500zM14 7l3 3"/>',
  qr: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2.500v2.500H14zM17.500 17.500H20V20h-2.500zM20 14v1M14 20h1"/>',
};
const GROUND = 'radial-gradient(74% 24% at 100% 0,rgba(218,189,184,.95),rgba(218,189,184,0) 72%),radial-gradient(84% 26% at 0 100%,rgba(216,201,187,.7),rgba(216,201,187,0) 70%)';
const branch = ([width, top, right]) => `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="rama-app" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 0.7843 0 0 0 0 0.6275 0 0 0 0 0.6157 0 0 0 1 0"/></filter></svg><img src="ill/rama.png" alt="" style="position:absolute;right:${right}px;top:${top}px;width:${width}px;opacity:.9;pointer-events:none;filter:url(#rama-app)"></img>`;
const p = (m, text, size, more = '', weight = 400, line = 1.4) => `<p style="margin:0;${type(size * m.k, weight, line)};${more}">${text}</p>`;
const head = (size, text, more = '', line = 1.04) => `<h1 style="margin:0;${type(size, 400, line, TITLE)};letter-spacing:-.01em;${more}">${text}</h1>`;
const button = (m, text, { icon = '', href = '#', off = false, look = 'solid', tall = 52, spins = false } = {}) => {
  const [paint, size, weight] = { solid: ['background:#93615D;color:#FFFFFF;border:1.5px solid #93615D', 19, 700], rose: ['background:#FFFDFA;color:#93615D;border:1.5px solid #93615D', 17, 600], plain: ['background:#FFFDFA;color:#4A4A4A;border:1.5px solid #4A4A4A', 16, 600] }[look];
  const wheel = '<span style="width:20px;height:20px;box-sizing:border-box;border-radius:50%;border:2.5px solid rgba(255,255,255,.4);border-top-color:#FFFFFF;flex-shrink:0"></span>';
  return `<a style="display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:${tall}px;padding:6px 16px;box-sizing:border-box;border-radius:18px;text-align:center;text-decoration:none;${paint}${off ? ';opacity:.4' : ''}" href="${href}"${off ? ' aria-disabled="true"' : ''} data-c="${look === 'solid' ? 'boton-solido' : 'boton'}">${spins ? wheel : icon && svg(I[icon], 21, 2)}<span style="${type(size * m.k, weight, 1.2)}">${text}</span></a>`;
};
const back = (m, text, href, icon = 'back') => `<a style="position:absolute;left:${m.back}px;top:${m.top}px;display:flex;align-items:center;gap:8px;min-height:44px;color:#4A4A4A;text-decoration:none" href="${href}" data-c="volver"><span style="width:36px;height:36px;border-radius:50%;background:#FFFDFA;display:flex;align-items:center;justify-content:center">${svg(I[icon], 18)}</span><span style="${type(14 * m.k, 500)}">${text}</span></a>`;
const note = (m, icon, text, more = '', size = 15) => `<p style="margin:0;display:flex;align-items:flex-start;gap:8px;${type(size * m.k, 400, 1.35)};${more}">${svg(I[icon], 18)}<span>${text}</span></p>`;
const RED = 'color:#A04640';

const SCREEN = /<div style="width:\d+px;(?:min-)?height:\d+px;position:relative;overflow:hidden;[^"]*" data-c="pantalla"[^>]*>/;
const END = '</div>\n</x-dc>';
/** A board cut in three: what comes before its screen, the screen's own frame, its content, and the rest. */
function open(d, id) {
  const s = read(d, id);
  const tag = once(s, SCREEN, id);
  const start = tag.index + tag[0].length;
  const close = s.indexOf(END, start);
  if (close < 0) throw new Error(`${id}: the screen's end is not there`);
  return { before: s.slice(0, tag.index), tag: tag[0], body: s.slice(start, close), after: s.slice(close) };
}
/** The sheet over a screen, veil included. */
const veil = (body, id) => {
  const at = body.indexOf('<div style="position:absolute;inset:0;background:rgba(74,74,74,.5)" data-c="velo">');
  if (at < 0) throw new Error(`${id} has no sheet`);
  return body.slice(at);
};
/** One board to write: `from` lends its frame; without a title it keeps its own. */
function board(d, { id, from = id, title, w, h, ground, body }) {
  const o = open(d, from);
  let tag = o.tag.replace(/width:\d+px;(?:min-)?height:\d+px/, `width:${w}px;height:${h}px`);
  if (ground) tag = tag.replace(/background-image:.*?;font-family|font-family/, `background-image:${GROUND};font-family`);
  const name = title || once(o.before, /<title>([^<]*)<\/title>/, from)[1];
  const html = (o.before + tag + body + o.after)
    .replace(/<title>[^<]*<\/title>/, () => `<title>${name}</title>`)
    .replace(/"\$preview":\{"width":\d+,"height":\d+\}/, `"$preview":{"width":${w},"height":${h}}`);
  return { f: `${id}.dc.html`, title: title && name, w, h, html };
}
/** Writes every board and places the new ones under the canvas's last row, after a note of their own. */
function write(out, key, text) {
  for (const [d, boards] of out) {
    const sheet = path.join(dir, d, 'canvas.json');
    const canvas = JSON.parse(fs.readFileSync(sheet, 'utf8'));
    const bottom = Math.max(...Object.values(canvas.boards).map((b) => b.y + b.h));
    let x = 0;
    for (const { f, title, w, h, html } of boards) {
      fs.writeFileSync(path.join(dir, d, f), html);
      if (canvas.boards[f]) { Object.assign(canvas.boards[f], title ? { w, h, title } : { w, h }); continue; }
      canvas.notes[key] ??= { x: 0, y: bottom + 200, text, kind: 'title1', maxW: 3000 };
      canvas.boards[f] = { x, y: bottom + 480, w, h, title };
      canvas.order.push(f);
      x += w + 80;
    }
    fs.writeFileSync(sheet, `${JSON.stringify(canvas, null, 1)}\n`);
  }
  console.log(out.map(([d, b]) => `${d}: ${b.length}`).join(', '));
}

module.exports = { back, board, branch, button, CRIMSON, dir, head, I, n, note, once, open, p, PHONE, RED, svg, TABLET, type, veil, write };
