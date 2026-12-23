// Follow-up 344u (owner, 2026-12-22): the four rules of 344s on every screen of both apps, with her five details.
// 1  A block with wide buttons, fields or options has no lines and no side padding: they are as wide as the screen's content.
// 2  A calendar or a day picker is a closed card and keeps its padding; its days are outlined, and a strip that scrolls fades out.
// 3  What stays between lines starts and ends with them, the visible tip of a row's arrow included.
// 4  Two lines that almost touch are one.
// It reads a converted screen as a tree, because the rules look at a block's neighbours and at the rows inside it.
const LINE = '1px solid #DABDB8';
const VOID = new Set(['img', 'br', 'wbr', 'input', 'path', 'circle', 'line', 'rect', 'polyline', 'ellipse', 'polygon', 'use', 'stop']);
// The share of its box that a row's arrow leaves empty at the right: the one that opens, and the ones that fold and unfold.
const CHEVRON = [[/d="M9 5l7 7-7 7"/, 7.15 / 24], [/d="M9 6l6 6-6 6"/, 8.1 / 24], [/d="M5 (?:9l7 7 7-7|15l7-7 7 7)"/, 4.15 / 24]];
const blank = (svg) => (CHEVRON.find(([d]) => d.test(print(svg))) || [])[1];

const parse = (html) => {
  const root = { tag: '', attrs: '', kids: [], up: null };
  let at = root;
  for (const m of html.matchAll(/<!--[\s\S]*?-->|<\/([\w-]+)\s*>|<([\w-]+)((?:"[^"]*"|[^">])*?)(\/?)>|[^<]+/g)) {
    if (m[1]) {
      // A browser ignores «</img>» and a closing tag too many (one staff tablet board has both): kept as written.
      if (VOID.has(m[1]) || !at.up) at.kids.push({ text: m[0], up: at });
      else if (at.tag === m[1]) at = at.up;
      else throw new Error(`unbalanced </${m[1]}> in <${at.tag}>`);
    }
    else if (m[2]) {
      const node = { tag: m[2], attrs: m[3], self: m[4], kids: [], up: at };
      at.kids.push(node);
      if (!m[4] && !VOID.has(m[2])) at = node;
    } else at.kids.push({ text: m[0], up: at });
  }
  if (at !== root) throw new Error('unbalanced board');
  return root;
};
const print = (n) => (n.text !== undefined ? n.text : `${n.tag ? `<${n.tag}${n.attrs}${n.self}>` : ''}${n.kids.map(print).join('')}${n.tag && !n.self && !VOID.has(n.tag) ? `</${n.tag}>` : ''}`);

// --- Reading and writing one element. ---------------------------------------------------------------------------------------
const css = (n) => (n.attrs?.match(/style="([^"]*)"/) || ['', ''])[1];
const setCss = (n, st) => { n.attrs = /style="/.test(n.attrs) ? n.attrs.replace(/style="[^"]*"/, () => `style="${st}"`) : `${n.attrs} style="${st}"`; };
const get = (n, p) => { const all = [...css(n).matchAll(new RegExp(`(?:^|;)\\s*${p}:([^;]*)`, 'g'))]; return all.length ? all[all.length - 1][1].trim() : ''; };
const drop = (n, p) => setCss(n, css(n).split(';').filter((d) => d && !d.trim().startsWith(`${p}:`)).join(';'));
const set = (n, p, v) => {
  const ds = css(n).split(';').filter(Boolean); let i = -1;
  ds.forEach((d, k) => { if (d.trim().startsWith(`${p}:`)) i = k; });
  if (i < 0) ds.push(`${p}:${v}`); else ds[i] = `${p}:${v}`;
  setCss(n, ds.join(';'));
};
const role = (n) => (n.attrs?.match(/data-c="([^"]*)"/) || ['', ''])[1];
const els = (n) => n.kids.filter((k) => k.tag);
const all = (n, test, into = []) => { for (const k of els(n)) { if (test(k)) into.push(k); all(k, test, into); } return into; };
const has = (n, test) => all(n, test).length > 0;
const up = (n, test) => { for (let e = n.up; e && e.tag; e = e.up) if (test(e)) return e; return null; };
const text = (n) => (n.text !== undefined ? n.text : n.kids.map(text).join(' '));
const sides = (v) => { const p = v.split(/\s+/); return [p[0], p[1] ?? p[0], p[2] ?? p[0], p[3] ?? p[1] ?? p[0]]; };
const short = ([t, r, b, l]) => (r === l ? (t === b ? (t === r ? t : `${t} ${r}`) : `${t} ${r} ${b}`) : `${t} ${r} ${b} ${l}`);
const zero = (n, p, side) => {
  const v = get(n, p); if (!v) return;
  const s = sides(v); s[side === 'right' ? 1 : 3] = '0'; set(n, p, short(s));
};
const painted = (n) => {
  const bg = get(n, 'background') || get(n, 'background-color');
  return (bg && !/^(transparent|none|#FAF7F2)$/.test(bg)) || /^(1|1\.5|2)px (solid|dashed)/.test(get(n, 'border')) || /inset/.test(get(n, 'box-shadow'));
};
const isOpen = (n) => n.tag && /^(transparent|#FAF7F2)$/.test(get(n, 'background')) && (get(n, 'border') === '0' || role(n) === 'primera-clase') && get(n, 'border-bottom') === LINE && (get(n, 'border-top') === LINE || role(n) === 'tarjeta-calendario');
const isCard = (n) => n.tag && get(n, 'border') === LINE && /20px$/.test(get(n, 'border-radius'));
const isColumn = (n) => { const d = get(n, 'display'); return d === '' || d === 'block' || (/flex/.test(d) && get(n, 'flex-direction') === 'column'); };
const isDivider = (n) => n.tag && get(n, 'height') === '1px';
const out = (n) => get(n, 'position') === 'absolute';

// --- Rule 1: is there a wide control in the block? A row of equal options counts; a small button inside a row does not. --------
// A row of a list is not a control, even the chosen one, which is filled.
const isControl = (n) => /^(boton|campo$)/.test(role(n)) || /role="radiogroup"/.test(n.attrs) || n.tag === 'input'
  || (n.tag === 'div' && /^1\.5px solid/.test(get(n, 'border')) && get(n, 'border-radius') === '14px')
  || (/^(a|button|label)$/.test(n.tag) && !/^(fila|clase|opcion)$/.test(role(n)) && painted(n) && parseFloat(get(n, 'min-height') || get(n, 'height')) >= 40);
// A caption over a group of options, wide or not, is a field of the form.
const isOptions = (n) => role(n) === 'tarjeta' && els(n).length > 1 && has(n, (k) => els(k).length > 1 && els(k).every((e) => /^(a|button)$/.test(e.tag) && isControl(e) && role(e) !== 'boton'));
// The branch chips over a list are options too, with no caption.
const isChips = (n) => role(n) === 'sucursal' && has(n, (k) => role(k) === 'filtros') && !text(n).replace(text(all(n, (k) => role(k) === 'filtros')[0]), '').trim();
const isWide = (n, block) => {
  if (/^inline/.test(get(n, 'display')) && get(n, 'width') !== '100%') return false;
  for (let e = n; e !== block; e = e.up) {
    const p = e.up; if (isColumn(p)) continue;
    if (/^inline/.test(get(p, 'display'))) return false;
    if (/grid/.test(get(p, 'display'))) continue;
    if (/^flex$/.test(get(p, 'display')) && !els(p).filter((k) => !out(k)).every((k) => painted(k) && /^1/.test(get(k, 'flex')))) return false;
  }
  return true;
};
// A strip that runs past the block («data-asoma») with days in it is a day picker too, named or not.
const peeks = (n) => /data-asoma="1"/.test(n.attrs);
const dayStrip = (n) => peeks(n) && els(n).length > 4 && els(n).every((d) => /^(a|button|span)$/.test(d.tag) && /^\s*(Hoy|lun|mar|mié|jue|vie|sáb|dom)(?=\s|$)/i.test(text(d)));
const DAYS = /^(calendario|fecha-de-inicio|tira-de-dias)$/;
// The loading calendar draws its days as grey bars, seven in a row.
const isDays = (n) => /^(semana|tarjeta-calendario)$/.test(role(n)) || has(n, (k) => DAYS.test(role(k)) || dayStrip(k) || (/repeat\(7,/.test(get(k, 'grid-template-columns')) && !has(k, isControl)));

const px = (v) => parseFloat(v) || 0;

// --- Rule 3: the first and the last piece of every row give up their side padding, down to the first one with a box of its own.
const flush = (n, side) => {
  if (!n.tag || out(n)) return;
  if (isDivider(n)) { zero(n, 'margin', side); return; }
  // A notification inside its open group stays under the group's words, not under its icon.
  const nested = side === 'left' && px(sides(get(n, 'padding') || '0')[3]) > 40;
  if (nested) { set(n, 'padding', short(sides(get(n, 'padding')).map((v, i) => (i === 3 ? '52px' : v)))); return; }
  zero(n, 'padding', side); drop(n, `padding-${side}`);
  if (n.tag === 'svg') return;
  const kids = els(n).filter((k) => !out(k));
  if (isColumn(n)) kids.forEach((k) => enter(k, side));
  else if (/flex/.test(get(n, 'display')) && kids.length) enter(kids[side === 'right' ? kids.length - 1 : 0], side);
};
const enter = (n, side) => {
  if (painted(n) && !isDivider(n)) return;
  if (/^-/.test(get(n, `margin-${side}`))) drop(n, `margin-${side}`);
  if (/^-/.test(sides(get(n, 'margin') || '0')[side === 'right' ? 1 : 3])) zero(n, 'margin', side);
  flush(n, side);
};
// The arrow's own drawing ends before its box does: that much of the box goes past the line, and the touch area stays.
const arrows = (n) => {
  for (const svg of all(n, (k) => k.tag === 'svg' && blank(k))) {
    const row = svg.up; const size = +(svg.attrs.match(/width="(\d+)"/) || [0, 16])[1];
    if (els(row).filter((k) => !out(k)).pop() !== svg || isColumn(row) || !/flex/.test(get(row, 'display'))) continue;
    // Every box between the arrow and the block ends where the block does.
    let ends = true;
    for (let e = row; e !== n && ends; e = e.up) ends = isColumn(e.up) || els(e.up).filter((k) => !out(k)).pop() === e;
    if (ends) set(svg, 'margin-right', `-${Math.round(size * blank(svg))}px`);
  }
};

// A row on its own ends with the screen's column too: a one-line notice («no se pagan todavía»), a title with «Ver todas».
const looseArrows = (root) => {
  for (const svg of all(root, (k) => k.tag === 'svg' && blank(k) > 5 / 24 && !get(k, 'margin-right'))) {
    let e = svg; let ends = isColumn(svg.up) === false;
    for (; ends && e.up.tag && !out(e.up) && !/^(pantalla|encabezado|hoja)/.test(role(e.up)); e = e.up) {
      const p = e.up;
      if (painted(p) || /^inline/.test(get(p, 'display')) && sides(get(p, 'padding') || '0')[1] !== '0' || /tarjeta|boton/.test(role(p))) ends = false;
      else if (!isColumn(p) && !/grid/.test(get(p, 'display'))) ends = els(p).filter((k) => !out(k)).pop() === e && els(p).length > 1;
      else if (px(sides(get(p, 'padding') || '0')[1])) break;
    }
    if (ends) set(svg, 'margin-right', `-${Math.round(+(svg.attrs.match(/width="(\d+)"/) || [0, 16])[1] * blank(svg))}px`);
  }
};

// --- Rule 4: what is right over a block, and how far. ----------------------------------------------------------------------------
const over = (n) => {
  let gap = px(get(n, 'margin-top'));
  for (let e = n; e.up; e = e.up) {
    const p = e.up; if (!isColumn(p) && !(/grid/.test(get(p, 'display')) && els(p).filter((k) => !out(k))[0] === e)) return null;
    const kids = els(p).filter((k) => !out(k)); const i = kids.indexOf(e);
    if (i > 0) return { node: kids[i - 1], gap: gap + px(get(p, 'gap')) + px(get(kids[i - 1], 'margin-bottom')) };
    if (!p.tag || out(p) || painted(p) || get(p, 'border-top')) return null;
    gap += px(sides(get(p, 'padding') || '0')[0]) + px(get(p, 'margin-top'));
  }
  return null;
};
const bottom = (n, gap = 0) => {
  if (isCard(n) || get(n, 'border-bottom') === LINE) return { node: n, gap };
  if (painted(n) || !isColumn(n)) return null;
  const last = els(n).filter((k) => !out(k)).pop();
  return last ? bottom(last, gap + px(sides(get(n, 'padding') || '0')[2])) : null;
};
const NEAR = 16;

const FADE = (d) => `linear-gradient(to right,#000 calc(100% - ${d}px),transparent)`;
const closeCard = (n) => {
  const cut = get(n, 'border-top') === '0'; // C12i draws it scrolled: its top half is under the header
  ['border-top', 'border-bottom', 'border-radius'].forEach((p) => { while (get(n, p)) drop(n, p); });
  set(n, 'background', '#FFFDFA'); set(n, 'border-radius', cut ? '0 0 20px 20px' : '20px'); set(n, 'border', LINE);
  if (cut) set(n, 'border-top', '0');
};
const days = (n, fits) => {
  for (const strip of all(n, (k) => (DAYS.test(role(k)) && role(k) !== 'calendario') || peeks(k))) {
    // On the white card a day needs its outline to read as a button, as in «Empieza».
    for (const d of els(strip)) if (get(d, 'border-radius') === '14px' && !get(d, 'border')) set(d, 'border', get(d, 'background') === '#93615D' ? '1px solid #93615D' : LINE);
    if (get(strip, 'overflow') !== 'hidden') continue;
    // It starts with the card's content and ends 8 px before its border, faded out: never cut by it.
    ['margin', 'padding'].forEach((p) => drop(strip, p));
    if (get(strip, 'gap') !== '8px') set(strip, 'gap', '8px');
    set(strip, 'margin-right', '-8px');
    // Every day fits: nothing to fade.
    if (fits) continue;
    // Drawn scrolled (E-D13c), it fades on the side it came from too.
    const moved = [strip, ...els(strip)].some((k) => /^-\d{2}/.test(get(k, 'margin-left')));
    const mask = moved ? FADE(34).replace('right,', 'right,transparent,#000 34px,') : FADE(34);
    set(strip, '-webkit-mask-image', mask); set(strip, 'mask-image', mask);
  }
};

const finishBlocks = (html, file) => {
  const root = parse(html);
  if (print(root) !== html) throw new Error(`${file}: the tree does not print back the board`);
  // Horario: «Cancelar una clase» stands under the Clases / Evaluaciones selector, as the app has it (owner, 2026-12-22).
  for (const l of all(root, (n) => role(n) === 'lista' && /^\s*Cancelar una clase/.test(text(n)))) {
    // E-H02 wraps each block of its body once, the selector with the week.
    const at = els(l.up).length === 1 ? l.up : l; const kids = els(at.up); const next = kids[kids.indexOf(at) + 1];
    const sel = next && [next, els(next)[0]].find((n) => n && role(n) === 'selector');
    if (!sel) continue;
    sel.up.kids.splice(sel.up.kids.indexOf(sel), 1);
    at.up.kids.splice(at.up.kids.indexOf(at), 0, sel); sel.up = at.up; set(sel, 'flex-shrink', '0');
  }
  const blocks = all(root, isOpen);
  const branches = blocks.filter((b) => role(b) === 'sucursal' && has(b, isControl)).length > 1;
  for (const b of blocks) {
    if (isDays(b)) {
      closeCard(b);
      // The week, its title or branch row and what filters it share 12 px at both sides.
      const inset = sides(get(b, 'padding') || '0'); const row = els(b).find((k) => role(k) !== 'tira-de-dias');
      if (px(inset[1]) < 14 && role(b) !== 'tarjeta-calendario') {
        set(b, 'padding', short([row && role(row) === '' && parseFloat(get(row, 'min-height')) >= 44 ? '4px' : '12px', '12px', '12px', '12px']));
        for (const row of els(b)) if (!DAYS.test(role(row)) && !peeks(row)) { flush(row, 'left'); flush(row, 'right'); }
        arrows(b);
      } else if (has(b, (k) => peeks(k))) set(b, 'padding', '14px 16px');
      continue;
    }
    // Two branches in a row float without lines, so each is a closed card.
    if (branches && role(b) === 'sucursal') { closeCard(b); continue; }
    // An aviso drawn as a box with square corners is the closed card.
    if (role(b) === 'primera-clase') { while (get(b, 'border')) drop(b, 'border'); closeCard(b); continue; }
    // «Sin plan activo» with its button stands where the plan's card does, over or under other blocks with buttons: a closed card.
    // The bubble of the invitation message (CW01b) is one too, with its own corners and padding.
    const bubble = /20px 20px 20px 6px/.test(get(b, 'border-radius'));
    if (bubble || (role(b) === 'estado' && /^\s*Sin plan activo/.test(text(b)) && all(b, isControl).some((c) => isWide(c, b)))) {
      closeCard(b); if (bubble) set(b, 'border-radius', '20px 20px 20px 6px');
      continue;
    }
    if (isOptions(b) || isChips(b) || all(b, isControl).some((c) => isWide(c, b))) {
      drop(b, 'border-top'); drop(b, 'border-bottom');
      flush(b, 'left'); flush(b, 'right');
      set(b, 'padding', '6px 0 0');
      arrows(b);
      continue;
    }
    if (role(b) === 'reserva') {
      // The day starts with the line, and the actions belong to the class over them: no line between the two (option B).
      for (const k of all(b, (e) => get(e, 'width') === '44px' && get(e, 'align-items') === 'center' && isColumn(e))) set(k, 'align-items', 'flex-start');
      for (const k of els(b)) if (get(k, 'justify-content') === 'flex-end') drop(k, 'border-top');
    }
    if (!/text-align:center/.test(css(b))) { flush(b, 'left'); flush(b, 'right'); }
    arrows(b);
    // «Quitar» at the end of a file is a disc of 36 px, or a bare icon of 20, in a touch box of 44: what shows ends with the line.
    for (const x of all(b, (k) => k.tag === 'a' && get(k, 'width') === '44px' && !painted(k) && els(k.up).pop() === k && ['archivo-elegido', 'campo-de-archivo'].some((c) => [role(k.up), role(b)].includes(c)))) set(x, 'margin-right', els(x)[0].tag === 'svg' ? '-16px' : '-4px');
    // The chosen row is filled, so it keeps 16 px inside.
    for (const k of els(b)) if (/background:#93615D/.test(css(k)) && sides(get(k, 'padding') || '0')[1] === '0') { set(k, 'padding', short(sides(get(k, 'padding')).map((v, i) => (i % 2 ? '16px' : v)))); set(k, 'border-radius', '16px'); }
    // A row this state leaves out keeps no line of its own.
    const kids = els(b); const end = kids[kids.length - 1];
    if (end && isDivider(end) && kids.length > 1) end.up.kids.splice(end.up.kids.indexOf(end), 1);
    kids.forEach((k, i) => { if (i && isDivider(k) && isDivider(kids[i - 1])) k.up.kids.splice(k.up.kids.indexOf(k), 1); });
  }
  // One outline for the days of every strip: «Empieza» still had the old scale's beige.
  for (const strip of all(root, (k) => DAYS.test(role(k)) || peeks(k))) for (const d of els(strip)) if (get(d, 'border') === '1px solid #D8C9BB') set(d, 'border', LINE);
  for (const card of all(root, isCard)) days(card, /tablet\/E-N(?:05|07|11\w?)T/.test(file));
  looseArrows(root);
  // The button of an empty state is as wide as the screen's content, and a link at the end of a title ends with it.
  for (const v of all(root, (n) => role(n) === 'vacio' && all(n, isControl).some((c) => isWide(c, n)))) { flush(v, 'left'); flush(v, 'right'); }
  for (const l of all(root, (n) => role(n) === 'enlace' && els(n.up)[0].tag === 'h2' && els(n.up).pop() === n)) zero(l, 'padding', 'right');
  // The detail beside a list starts with its rose card, with no line over it (03T).
  for (const n of all(root, (n) => role(n) === 'panel' && get(n, 'border-top') === LINE && has(n, isControl))) { drop(n, 'border-top'); set(n, 'padding', '0'); }
  // The upload box is its dashed line alone, not a second square one around it.
  for (const f of all(root, (n) => role(n) === 'campo-de-archivo' && get(n, 'border-radius') === '0')) {
    const line = els(f)[0]; if (get(line, 'inset') !== '4.5px') continue;
    set(f, 'border', '0'); set(line, 'inset', '0');
  }
  // A caption in a block of rows takes its own line, so its space over it counts.
  for (const c of all(root, (n) => n.tag === 'span' && role(n.up) === 'datos' && isColumn(n.up) && !get(n.up, 'display') && /^\s*Desglose\s*$/.test(text(n)))) set(c, 'display', 'block');
  // E-P09T: its content fits now, so it starts under the title instead of ending at the foot.
  if (/tablet\/E-P09a?T/.test(file)) for (const c of all(root, (n) => out(n) && get(n, 'justify-content') === 'flex-end' && get(n, 'top') === '0')) { set(c, 'top', '170px'); set(c, 'justify-content', 'flex-start'); }
  // The one option left is chosen and filled: no lines of its own (E-R12).
  for (const o of all(root, (n) => role(n) === 'opcion' && isOpen(n) && els(n).length === 1 && /data-sel/.test(els(n)[0].attrs))) { drop(o, 'border-top'); drop(o, 'border-bottom'); }
  // Horario keeps 10 px between the selector and the week; E-H04a, drawn scrolled, cuts the week under it.
  for (const w of all(root, (n) => role(n) === 'semana')) { const p = over(w); if (p && role(p.node) === 'selector' && p.gap < 10) set(w, 'margin-top', `${10 - p.gap}px`); }
  for (const h of all(root, (n) => out(n) && get(n, 'height') === '150px' && els(n).some((k) => role(k) === 'selector'))) { set(h, 'height', '196px'); set(h, 'background', 'linear-gradient(#FAF7F2 192px,rgba(250,247,242,0))'); }
  // The button under a tablet form is as wide as the form (12Ti).
  for (const c of all(root, (n) => role(n) === 'columna' && get(n, 'width') === '480px' && role(els(n)[0] || n) === 'boton-solido')) {
    const prev = over(c); if (prev && get(prev.node, 'width') === '560px') set(c, 'width', '560px');
  }
  const flat = all(root, isOpen);
  for (const b of flat) {
    // «Cómo funciona el estudio» is not a fourth item of «Tu primera clase»: 24 px between the two, each with its lines.
    if (/\/(?:C29|29T)/.test(file) && /^\s*Cómo funciona el estudio/.test(text(b))) { set(b, 'margin-top', '14px'); continue; }
    const above = over(b); const line = above && bottom(above.node, above.gap);
    // Its padding gone, a block of controls keeps 12 px to the line under it (E-D04e).
    if (above && above.gap < 8 && role(above.node) !== '' && /^6px 0 0$/.test(get(above.node, 'padding'))) set(above.node, 'padding', `6px 0 ${12 - above.gap}px`);
    if (!line || line.gap > NEAR) continue;
    drop(b, 'border-top');
    if (flat.includes(line.node)) set(b, 'margin-top', `${px(get(b, 'margin-top')) - line.gap}px`);
  }
  // The same over a closed card: its border is the line. «Cambias tu cita…» keeps its own, as approved in 344s.
  for (const card of all(root, (n) => isCard(n) && !/^(boton|campo|aviso|hoja)/.test(role(n)) && !/^(a|button)$/.test(n.tag) && !up(n, (e) => /^hoja/.test(role(e)) && els(e)[0] === n))) {
    const above = over(card); const line = above && bottom(above.node, above.gap);
    if (line && line.gap <= NEAR && flat.includes(line.node) && role(line.node) !== 'cambias-tu-cita') drop(line.node, 'border-bottom');
  }
  return print(root);
};
module.exports = { finishBlocks, parse, print };
