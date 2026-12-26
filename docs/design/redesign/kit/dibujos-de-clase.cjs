// The drawing of each class in its 48 pt disc, as approved on 2026-12-24: one of its own for Reformer, Mat, Barre, Prenatal
// and 60+, in every client and staff board that shows the disc. The studio gives no Cadillac class, so the boards' examples
// become a class it does give. It may run again: the result is the same.
// Usage: node dibujos-de-clase.cjs [design folder]   (the drawings come from the apps' own copies, assets/ill/class-*.png)
const fs = require('fs');
const path = require('path');

const dir = process.argv[2] || path.join(__dirname, '../../../../design');
const FOLDERS = ['client/phone', 'client/tablet', 'staff/phone', 'staff/tablet'];
const NAMES = [['prenatal', /prenatal/i], ['60', /60\+/], ['barre', /barre/i], ['reformer', /reformer/i], ['mat', /\bmat\b/i]];
const CLASS = />([^<>]*(?:Reformer|\bMat\b|Barre|Prenatal|60\+)[^<>]*)</;
const DISC = /(<span style="width:48px;height:48px;border-radius:50%;background:#EFE1DD;[^"]*">\s*)<img src="ill\/(?:cobra_t|reformer_t|plank_t|side_t|class-[\w-]+)\.png"[^>]*>/g;
const disc = (name) => `<img src="ill/class-${name}.png" alt="" style="position:absolute;left:0;top:0;width:48px;height:48px">`;
const withoutIcons = (s) => s.replace(/<svg[\s\S]*?<\/svg>/g, (x) => ' '.repeat(x.length));

/** «Cadillac» as a class. A filter row that already has Barre takes Prenatal; the unit «Cadillac 1» is equipment and stays. */
function rename(s) {
  const chips = /(line-height:1\.2;?">)Cadillac(<\/span><\/a>)/g;
  const filter = />\s*Barre\s*<\/span><\/a>/.test(s) ? 'Prenatal' : 'Barre';
  return s
    .replace(chips, `$1${filter}$2`)
    .replace(/(no hay )Cadillac/g, `$1${filter}`)
    .replace(/Cadillac(?! \d)/g, 'Barre');
}

/** The main card of a class drew the plank for Cadillac; any class but Mat and Reformer takes the side stretch, as the app does. */
const mainCard = (s, had) => (!had ? s : s.replace(/<img src="ill\/plank\.png"([^>]*?)width:([\d.]+)px;opacity:\.9/g, (_, before, w) => `<img src="ill/side.png"${before}width:${Math.round(w * 1.15)}px;opacity:.9`));

/** The approved example of Reservar shows the five classes, one a row. */
function fiveClasses(s) {
  const row = [...s.matchAll(DISC)].map((m) => m.index + m[0].length);
  const want = ['Barre', 'Reformer Pilates', 'Mat Pilates', 'Prenatal', '60+'];
  if (row.length !== want.length) throw new Error(`C03-reservar has ${row.length} rows`);
  for (let i = row.length - 1; i >= 0; i -= 1) {
    const m = CLASS.exec(withoutIcons(s.slice(row[i], row[i] + 3000)));
    const at = row[i] + m.index + 1;
    s = s.slice(0, at) + want[i] + s.slice(at + m[1].length);
  }
  return s;
}

const out = [];
for (const d of FOLDERS) {
  for (const f of fs.readdirSync(path.join(dir, d)).filter((x) => x.endsWith('.dc.html')).sort()) {
    const was = fs.readFileSync(path.join(dir, d, f), 'utf8');
    let s = mainCard(rename(was), /Cadillac(?! \d)/.test(was));
    if (f === 'C03-reservar.dc.html') s = fiveClasses(s);
    let discs = 0;
    s = s.replace(DISC, (all, open, at) => {
      const m = CLASS.exec(withoutIcons(s.slice(at + all.length, at + all.length + 3000)));
      const name = m && NAMES.find(([, re]) => re.test(m[1]));
      if (!name) throw new Error(`${d}/${f}: a disc without a class beside it`);
      discs += 1;
      return open + disc(name[0]);
    });
    if (/ill\/\w+_t\.png/.test(s)) throw new Error(`${d}/${f}: an old drawing is left`);
    if (discs || s !== was) out.push([d, f, s, discs]);
  }
}

// Every board is worked out before any is written.
const assets = path.join(__dirname, '../../../../packages/mobile-core/assets/ill');
const pictures = fs.readdirSync(assets).filter((f) => /^class-.*\.png$/.test(f)).map((f) => [f, fs.readFileSync(path.join(assets, f))]);
if (pictures.length !== 10) throw new Error(`${pictures.length} class drawings in ${assets}, not 10`);
// Every folder of boards carries the pictures its boards load.
for (const d of ['system', ...FOLDERS]) for (const [f, png] of pictures) fs.writeFileSync(path.join(dir, d, 'ill', f), png);
for (const [d, f, s] of out) fs.writeFileSync(path.join(dir, d, f), s);
for (const d of FOLDERS) {
  const own = out.filter((x) => x[0] === d);
  console.log(`${d}: ${own.length} boards, ${own.reduce((n, x) => n + x[3], 0)} discs`);
}
if (process.env.LIST) for (const [d, f, , n] of out) console.log(`${d}/${f}\t${n}`);
