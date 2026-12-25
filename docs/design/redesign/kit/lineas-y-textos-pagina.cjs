// The rules of follow-ups 370 and 371, read on an open board by lineas-y-textos.cjs. It runs inside the page, so it
// stands alone: it returns the declarations to change by element number and touches nothing itself.
module.exports = ({ name, folder, sin, casos }) => {
  const SOFT = '#EADAD6'; const SOFT_RGB = 'rgb(234, 218, 214)';
  const O = 'Oranienbaum,serif'; const F = "'Fira Sans',sans-serif";
  const root = document.querySelector('[data-c="pantalla"]') || document.body;
  const width = root.getBoundingClientRect().width;
  const web = folder === 'web'; const tablet = /tablet/.test(folder); const webPhone = web && width < 500;
  const edits = {}; const raros = [];
  // The phone's own lock screen (E-I15) is not ours to restyle.
  if (/^E-I15/.test(name)) return { edits, raros, textos: 0, lineasAntes: 0, lineasDespues: 0 };
  const edit = (el) => (edits[el.dataset.k] ||= { set: {}, drop: [] });
  const cs = (el) => getComputedStyle(el); const box = (el) => el.getBoundingClientRect();
  const visible = (c) => { const m = c.match(/[\d.]+/g); return !!m && c !== 'transparent' && (m.length < 4 || +m[3] > 0.1); };
  // The studio's own images, the phone's own screens and the example receipts keep their type and lines.
  const foreign = (el) => !!el.closest('svg,style,script,[style*="linear-gradient(120deg"],[data-c="aviso-push"],[data-c="ventana-del-sistema"],[data-c="teclado"]');
  const nodes = [...root.querySelectorAll('[data-k]')].filter((el) => !foreign(el));

  // --- Text -------------------------------------------------------------------------------------------------------------
  const own = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim());
  const copy = (el) => el.textContent.replace(/\s+/g, ' ').trim();
  const NUMBER = /^[−–+-]?\s?(Bs\s?)?\d[\d.,:%/\s]*(h|min)?$/;
  const DAY = /^(Hoy|lun|mar|mié|jue|vie|sáb|dom|[LMXJVSD])(?![a-záéíóú])/i;
  const DAYS = '[data-c="tira-de-dias"],[data-c="fecha-de-inicio"],[data-c="calendario"],[data-c="tarjeta-calendario"],[data-c="semana"],[data-c="mes"]';
  const MOMENT = /^(Elige|tu plan$|próximo$|plan$|Muy pronto|abrimos|Emma Pilates$|Studio$|¡?Pago|confirmado|Tu pago está|en revisión$|Revisa tu correo|El correo no llegó|Bienvenida|a Emma$|Pilates Studio|Gana una clase|por cada amiga)/;
  // A small caption in capitals over a group of rows becomes a section title.
  const GROUP = /^(Más adelante|Elige una sucursal|Planes disponibles|¿Otra evaluación|Pagado|Comprobante|Por revisar|Ya revisados|Contactos|Esta semana · (clases por día|evaluaciones)|Horarios semanales|Cómo funciona|Datos de la factura|Desglose|El equipo|Frecuentes|Todos los países|(lunes|martes|miércoles|jueves|viernes|sábado|domingo) \d+ (oct|nov|dic))/;
  const texts = nodes.filter((el) => own(el) && box(el).width > 0).map((el) => {
    const s = cs(el); return { el, t: copy(el), fam: s.fontFamily.split(',')[0].replace(/["']/g, ''), size: parseFloat(s.fontSize), w: +s.fontWeight, upper: s.textTransform === 'uppercase' };
  }).filter((x) => /^(Fira Sans|Crimson Pro|Oranienbaum)$/.test(x.fam));

  // A board in large type multiplies its texts: the factor is read back so the new size grows as much.
  const near = (v) => Math.abs(v - Math.round(v)) < 0.03;
  const FACTORS = [1.3, 1.45, 1.4, 1.5, 1.25, 1.2, 1.15, 1.12, 1.1, 1.05];
  const large = texts.some((x) => !near(x.size)) || /letra-(gr|a)|E-D01m|E-S07n|E-P02g/.test(name);
  const adapted = /^12Tb/.test(name); // drawn 1.05 to 1.12 larger for the tablet, not large type
  const known = { 'Fira Sans': [11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21], 'Crimson Pro': [18, 19, 20, 22, 24, 25, 26, 28, 30, 32, 34, 80], Oranienbaum: [32, 33, 34, 36, 38, 40, 42, 44, 46, 48, 50, 52, 54, 56] };
  const score = (f) => texts.filter((x) => x.fam === 'Fira Sans' && near(x.size / f) && known['Fira Sans'].includes(Math.round(x.size / f))).length;
  const main = large ? FACTORS.reduce((a, b) => (score(b) > score(a) ? b : a)) : 1;
  const split = (x) => {
    if (!large) return [x.size, 1];
    const fits = (f) => Math.abs(x.size / f - Math.round(x.size / f)) < 0.04 && known[x.fam].includes(Math.round(x.size / f));
    if (x.size === 63) return [50, 1.25];
    if (adapted && x.fam === 'Oranienbaum') return [Math.round(x.size), 1];
    const f = (x.fam === 'Fira Sans' ? [main, ...FACTORS, 1] : x.fam === 'Crimson Pro' && x.size === 42 ? [1.5] : [1.15, 1.25, 1.1, 1.2, 1.45, 1.3, 1.04, 1]).find(fits);
    if (!f && adapted) return [Math.round(x.size), 1];
    if (!f) { raros.push(`${x.fam} ${x.size}`); return [x.size, 1]; }
    return [Math.round(x.size / f), f];
  };
  const STYLE = {
    momento: [O, tablet ? 64 : 44, 400, 1.04], momentoChico: [O, 44, 400, 1.04], titulo: [O, 34, 400, 1.1], cifra: [O, 38, 400, 1.1],
    seccion: [F, 20, 600, 1.25], boton: [F, web ? 16 : 17, 600, 1.2], texto: [F, web ? 15 : 16, 400, 1.4], fila: [F, web ? 15 : 16, 500, 1.35], valor: [F, web ? 15 : 16, 600, 1.3],
    control: [F, 16, 400, 1.4], botonLinea: [F, 16, 600, 1.2], linea: [F, 14, 400, 1.45], linea5: [F, 14, 500, 1.45], enlace: [F, 14, 600, 1.2], etiqueta: [F, 12, 600, 1.2], bandera: [F, 20, 400, 1],
    // The four cases the rule left undrawn (follow-up 372).
    horaGrande: [O, 38, 400, 1.1], horaTarjeta: [F, 20, 600, 1.25], horaLista: [F, 20, 600, 1.25],
    anillo: [O, tablet ? 104 : 80, 400, 1], codigo: [O, 34, 400, 1.1, '.04em'], codigoLargo: [F, 20, 600, 1.25, '.04em'], informe: [O, 38, 400, 1.1],
    ...casos,
  };
  const role = (x) => {
    const { el, t, fam, w } = x; const [b, f] = split(x); x.f = adapted ? 1 : f;
    const inside = (c) => el.closest(c); const number = NUMBER.test(t);
    if (/^\p{RI}\p{RI}$/u.test(t)) return 'bandera';
    if (fam === 'Fira Sans' && b >= 70) return null; // the clock of the phone's lock screen
    if (fam !== 'Fira Sans' && b >= 80 && b <= 104 && number && !/Bs/.test(t)) return 'anillo'; // the count inside Mi plan's ring
    if (fam === 'Oranienbaum') {
      if (web && b >= 50 && /informes/.test(name)) return 'informe';
      if (/^\d\d?:\d\d$/.test(t) && b === 54) return 'horaGrande';
      if (b === 33 && web) return 'titulo';
      if (number || b === 38 && !/^(Bienvenida|Pilates)/.test(t) || (web && b === 42) || /^\d+ de \d+$/.test(t)) return 'cifra';
      if (!web && MOMENT.test(t) && !/^\d/.test(t)) return b >= (tablet ? 50 : width < 340 ? 99 : 37) ? 'momento' : tablet && b >= 40 ? 'momentoChico' : 'titulo';
      return 'titulo';
    }
    if (fam === 'Crimson Pro') {
      if (b >= 21 && /^[A-Z0-9-]{4,}$/.test(t)) return t.length > 14 ? 'codigoLargo' : 'codigo';
      if (web && inside('[data-c="menu-lateral"]') && !number) return 'marca';
      if (/^\d{1,2}$/.test(t) && (inside(DAYS) || DAY.test(copy(el.parentElement)))) return 'boton';
      if (/^\d\d?:\d\d(\s·|$)/.test(t)) return b >= 26 ? 'horaTarjeta' : 'horaLista';
      if (/^[−+-]?\s?Bs/.test(t) && (b < 24 || inside('[data-c="fila"]'))) return 'valor';
      if (b === 18 && /^Confirma tu correo/.test(t)) return 'valor'; // the subject of the e-mail she received, drawn small
      return 'seccion';
    }
    if (x.upper && GROUP.test(t) && b >= 13) return 'grupo';
    if (b === 11) return 'etiqueta';
    if (b === 12) return web && inside('[data-c="filtros"]') ? 'enlace' : w === 700 ? 'etiqueta' : null;
    if (b === 13) return w >= 600 ? 'enlace' : 'linea';
    if (b === 14) {
      if (w === 700) return 'enlace';
      if (inside('[data-c="que-incluye"]') && w === 400) return 'texto';
      if (web && inside('[data-c="menu-lateral"]') && w < 600 && b === 14) return w === 500 ? 'fila' : 'texto';
      if (web && inside('[data-c="tabla"]') && w < 600) {
        const over = el.previousElementSibling; const second = over && box(over).bottom <= box(el).top + 2 && own(over);
        return second ? null : w === 500 ? 'fila' : 'texto';
      }
      return null;
    }
    if (w === 700) return 'boton';
    if (w === 600 && (b === 20 || (b === 17 && !web))) return null; // a section, a total or a button, as drawn
    if (web && b === 17 && inside('[data-c="menu-lateral"]')) return null;
    if (web && b === 16 && w === 600 && inside('a,button')) return null;
    if (w === 600 && inside('[data-c^="boton"]')) return inside('[data-c="boton-solido"]') ? 'boton' : web ? (b === 16 ? null : 'botonLinea') : 'botonLinea';
    // Safari on an iPhone zooms into a field whose text is under 16.
    if (webPhone && inside('[data-c="campo"],[data-c="buscar"]') && w === 400) return 'control';
    return w === 600 ? 'valor' : w === 500 ? 'fila' : 'texto';
  };
  STYLE.grupo = STYLE.seccion; STYLE.marca = [F, 17, 600, 1.2];
  let changed = 0;
  if (!sin.includes('textos')) for (const x of texts) {
    const r = role(x); if (!r) continue;
    const [fam, size, weight, lead, space] = STYLE[r]; const px = Math.round(size * x.f * 100) / 100;
    const want = { 'font-family': fam, 'font-size': `${px}px`, 'font-weight': String(weight) };
    const same = fam.replace(/["']/g, '').startsWith(x.fam) && Math.abs(px - x.size) < 0.02 && weight === x.w && r !== 'grupo';
    if (same) continue;
    changed += 1; const e = edit(x.el);
    if (!fam.replace(/["']/g, '').startsWith(x.fam)) e.set['font-family'] = want['font-family'];
    e.set['font-size'] = want['font-size']; if (weight !== x.w) e.set['font-weight'] = want['font-weight'];
    e.set['line-height'] = String(lead);
    const spaced = cs(x.el).letterSpacing;
    if (space) e.set['letter-spacing'] = space;
    else if (fam === F && spaced !== 'normal' && x.fam !== 'Fira Sans') e.set['letter-spacing'] = 'normal';
    if (r === 'grupo') { e.set['text-transform'] = 'none'; e.set['letter-spacing'] = 'normal'; }
  }

  // --- Lines ------------------------------------------------------------------------------------------------------------
  const layer = (el) => el.closest('[data-c="hoja"],[data-c="hoja-de-acceso"],[data-c="dialogo"],[data-c="menu-emergente"],[data-c="panel-lateral"]') || root;
  const chain = (el) => { const o = []; for (let e = el; e && e !== root; e = e.parentElement) if (e.dataset.c) o.push(e.dataset.c); return o.join(' '); };
  const words = [];
  { const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) { const n = w.currentNode; if (!n.data.trim() || foreign(n.parentElement)) continue; const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect(); if (b.width < 2) continue;
      const p = n.parentElement; const s = cs(p);
      const title = /Oranienbaum/.test(s.fontFamily) || s.textTransform === 'uppercase' || !!p.closest('h1,h2,h3,h4') || (/Crimson/.test(s.fontFamily) && !NUMBER.test(copy(p)));
      words.push({ b, p, title: title && !p.closest('[data-c="fila"]'), layer: layer(p) }); } }
  const H = []; const V = [];
  for (const el of nodes) {
    const s = cs(el); const b = box(el); if (s.visibility === 'hidden' || (b.width < 1 && b.height < 1)) continue;
    const side = (k) => { const w = parseFloat(s[`border${k}Width`]); return w > 0 && w <= 2 && s[`border${k}Style`] !== 'none' && visible(s[`border${k}Color`]) ? w : 0; };
    const [t, r, bo, l] = ['Top', 'Right', 'Bottom', 'Left'].map(side);
    if (b.height >= 24 && !t && !bo) { if (l) V.push({ x: b.left, y: b.top, h: b.height }); if (r) V.push({ x: b.right, y: b.top, h: b.height }); }
    if (b.width <= 2 && b.width > 0 && b.height >= 16 && visible(s.backgroundColor) && !el.children.length) V.push({ x: b.left, y: b.top, h: b.height });
    if (b.width < 80 || l || r) continue;
    if (t) H.push({ el, src: 'top', y: b.top, x: b.left, w: b.width, color: s.borderTopColor });
    if (bo) H.push({ el, src: 'bottom', y: b.bottom, x: b.left, w: b.width, color: s.borderBottomColor });
    if (b.height > 0 && b.height <= 2 && !el.children.length && visible(s.backgroundColor)) H.push({ el, src: 'div', y: b.top, x: b.left, w: b.width, color: s.backgroundColor });
    // A line this script drew already.
    if (s.backgroundImage.includes(SOFT_RGB)) H.push({ el, src: 'hecha', y: b.top, x: b.left, w: b.width, color: SOFT_RGB });
  }
  const isTable = (h) => web && width >= 700 && h.w >= 600 && [h.el, h.el.nextElementSibling, h.el.previousElementSibling].filter(Boolean).some((n) => {
    const nb = box(n); if (nb.height < 20 || nb.height > 200) return false;
    const xs = new Set(words.filter((t) => n.contains(t.p)).map((t) => Math.round(t.b.left / 40)));
    return xs.size >= 4 && (cs(n).display === 'grid' || [...n.querySelectorAll('div,a')].some((q) => cs(q).display === 'grid') || n.children.length >= 4);
  });
  const isGrid = (h) => web && ((h.color === 'rgb(239, 225, 221)' && h.w < 220) || V.filter((v) => v.x >= h.x - 2 && v.x <= h.x + h.w + 2 && v.y - 4 <= h.y && v.y + v.h + 4 >= h.y && v.h > 100).length >= 3);
  const ROSA = 'rgb(147, 97, 93)';
  const solid = (row) => !!row && [row, ...row.children].some((c) => cs(c).backgroundColor === ROSA && (c === row || box(c).width > 200));
  const lead = (row) => { const L = box(row); return [...row.querySelectorAll('svg,span,div,img')].find((k) => { const r = box(k); return r.left - L.left < 20 && r.width >= 14 && r.width <= 70 && Math.abs(r.width - r.height) < 4 && (/^(svg|IMG)$/.test(k.tagName) || parseFloat(cs(k).borderRadius) >= 8); }); };
  const rowWords = (row) => words.filter((t) => row.contains(t.p));
  const total = (row) => /^\s*total/i.test(row.textContent || '');
  const fact = (row) => !row || (!lead(row) && !row.matches('a') && !row.querySelector('a,[role=button],[data-c=boton],button,path') && box(row).height <= 90 && rowWords(row).filter((t) => t.b.left - box(row).left < 30).length <= 1);
  const seen = new Map();
  const facts = (el) => { const p = el.parentElement; if (!seen.has(p)) seen.set(p, [...p.children].filter((k) => box(k).height > 10 && !total(k)).every(fact)); return seen.get(p); };
  const flat = (p) => /^(normal|0px)$/.test(cs(p).rowGap);
  const twin = (a, b) => a && b && a.tagName === b.tagName && (a.dataset.c || '') === (b.dataset.c || '') && Math.abs(box(a).width - box(b).width) < 2;
  const off = []; let kept = 0; let counted = 0;
  if (!sin.includes('lineas')) for (const h of H) {
    const { el, src } = h; const c = chain(el);
    if (/menu-lateral/.test(c) || /tabla/.test(c) || /calendario|\bmes\b/.test(c) || (/pie/.test(c) && src === 'top') || isGrid(h) || isTable(h)) continue;
    counted += 1;
    if (src === 'hecha') { kept += 1; continue; }
    let next = null; let prev = null;
    if (src === 'div') { next = el.nextElementSibling; prev = el.previousElementSibling; }
    else if (src === 'top') { next = el; prev = el.previousElementSibling; }
    else if (twin(el, el.nextElementSibling)) { next = el.nextElementSibling; prev = el; }
    const mine = words.filter((t) => t.layer === layer(el) && Math.min(t.b.right, h.x + h.w) - Math.max(t.b.left, h.x) > 0 && t.b.bottom <= h.y + 3).sort((a, b) => b.b.bottom - a.b.bottom)[0];
    const underTitle = src !== 'bottom' && mine && mine.title && h.y - mine.b.bottom < 44;
    const between = next && prev && !underTitle && flat(el.parentElement);
    const draw = between && !solid(next) && !solid(prev) && (total(next) || !facts(el));
    const clear = () => { if (src === 'div') edits[el.dataset.k] = { remove: true }; else { const e = edit(el); for (const p of [`border-${src}`]) { if (el.style[src === 'top' ? 'borderTopWidth' : 'borderBottomWidth'] && !new RegExp(`(^|;)\\s*border-${src}:`).test(el.getAttribute('style') || '')) e.set[p] = '0'; else e.drop.push(p); } } };
    if (!draw) { clear(); if (src !== 'div' && !between) off.push(el); continue; }
    kept += 1;
    const mark = lead(next); const from = rowWords(next).filter((t) => !mark || t.b.left >= box(mark).right).map((t) => t.b.left);
    const inset = from.length && !total(next) ? Math.max(0, Math.round(Math.min(...from) - box(next).left)) : 0;
    const paint = { 'background-image': `linear-gradient(${SOFT},${SOFT})`, 'background-repeat': 'no-repeat', 'background-position': 'right top', 'background-size': `calc(100% - ${inset}px) 1px`, 'background-origin': 'border-box' };
    if (src === 'div') { const at = Math.max(0, Math.round(Math.min(...(from.length ? from : [h.x])) - h.x)); edit(el).set.background = total(next) || !at ? SOFT : `linear-gradient(to right,transparent ${at}px,${SOFT} ${at}px)`; }
    else if (inset && cs(next).backgroundImage === 'none') { clear(); Object.assign(edit(next).set, paint); if (src === 'top') { edit(next).drop = edit(next).drop.filter((p) => p !== 'border-top'); edit(next).set['border-top'] = '1px solid transparent'; } }
    else edit(el).set[`border-${src}`] = `1px solid ${SOFT}`;
  }
  // Two blocks that lost their lines keep 16 px between them.
  for (const el of new Set(off)) { const n = el.nextElementSibling; if (!n || !off.includes(n)) continue;
    const last = rowWords(el).sort((a, b) => b.b.bottom - a.b.bottom)[0]; if (last && (last.title || rowWords(el).some((t) => t.title && Math.abs(t.b.bottom - last.b.bottom) < 12))) continue; // a title and its own list
    const g = box(n).top - box(el).bottom; if (g >= 0 && g < 16) edit(n).set['margin-top'] = `${(parseFloat(cs(n).marginTop) || 0) + 16 - Math.round(g)}px`; }
  return { edits, raros: [...new Set(raros)], textos: changed, lineasAntes: counted, lineasDespues: kept };
};
