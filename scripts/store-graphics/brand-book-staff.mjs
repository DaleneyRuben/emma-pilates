// The Emma Pilates Staff store graphics in the Brand Book look, approved by
// the owner on 2026-12-18: the screenshots of design follow-ups 343 and 343a
// and the S-C Play feature graphic and App Store header of follow-up 343c
// (docs/design/prompts/followups/343-*.md, 343a-*.md and 343c-*.md). They use
// the system of the client graphics (brand-book.mjs).
//
//   node scripts/store-graphics/brand-book-staff.mjs [shots|brand]
//
// Screenshots: a Marfil ground, Oranienbaum headlines in Plomo cálido with a
// Palo de rosa rule, the colour logo and a sub-line for the team on the first
// frame, an architect's render in a large circle on each frame, soft Arena and
// Rosa empolvado circles, a plain black iPhone or iPad with the real staff
// screen (1.7.0) and one piece of it lifted out as a callout. Feature graphic
// and header (S-C): the reformer room's lit arches seen from the front, the
// centre arch behind the line-only Marfil logo, «PILATES STUDIO» above «Emma»
// and «EQUIPO» under the logo, in Fira Sans Medium.
//
// Each store size is laid out at its own aspect ratio (540 CSS px wide on the
// phone and 1032 on the tablet, as tall as the size needs), then scaled so the
// PNG comes out at the store's exact pixel size. No image shows a price.
//
// Sources, in scripts/store-graphics/brand-book/: the staff app screens
// (staff/cap/, from docs/store/graphics/raw/staff/), the architect's renders
// (staff/img/) and the logo files (img/). The fonts come from Google Fonts, so
// the script needs network access. Playwright comes from the admin web.
//
// The renders are the architect's (Núcleo Diseño Interior), used with written
// permission (2026-12-18). No higher-resolution originals exist: the files are
// the images embedded in the presentation PDF, upscaled with Lanczos and a
// light unsharp mask. None is retouched:
//
// - arcos-frente.jpg is page 14 cropped to the header's ratio around its
//   centre arch.
// - recepcion.jpg is page 9: the frames place it so the studio's wall logo and
//   the restroom doors stay out of the circle.
// - casilleros-shop.jpg is page 11: the frames place it clear of its signs.
import { createRequire } from "node:module";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const root = path.resolve(import.meta.dirname, "../..");
const require = createRequire(path.join(root, "apps/admin-web/package.json"));
const { chromium } = require("@playwright/test");

const graphics = path.join(root, "docs/store/graphics");
const asset = (file) => pathToFileURL(path.join(import.meta.dirname, "brand-book", file)).href;

const B = { plomo: "#4A4A4A", palo: "#B68382", empolvado: "#DABDB8", arena: "#D8C9BB", marfil: "#FAF7F2" };
const FONTS =
  '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;500&family=Oranienbaum&display=swap">';

// The five frames, in store order: the file name (also the capture's) and the
// headline.
const shots = [
  { file: "1-agenda", head: "Tu agenda del día, clara" },
  { file: "2-asistentes", head: "Marca asistencia en un toque" },
  { file: "3-buscar", head: "Encuentra a cualquier clienta" },
  { file: "4-clienta", head: "Su plan y sus clases, a la vista" },
  { file: "5-codigo", head: "Suma clientas con tu código" },
];
const SUB = "Para instructoras y recepción de Emma Pilates Studio";

// The same store sizes as the client app.
const targets = [
  { out: "play/phone", device: "p", width: 1080, height: 1920 },
  { out: "play/tablet", device: "t", width: 1440, height: 2560 },
  { out: "apple/iphone-6.3", device: "p", width: 1206, height: 2622 },
  { out: "apple/iphone-6.9", device: "p", width: 1320, height: 2868 },
  { out: "apple/ipad-13", device: "t", width: 2064, height: 2752 },
];

// The captures: an iPhone 16 Pro at 402 × 874 pt with its own 9:41 status bar,
// and an iPad Pro 11 at 834 × 1210 pt whose English status bar is scrolled out
// of the frame (24 pt).
const U = { p: [402, 874], t: [834, 1210] };
const TSCROLL = 24;
const cap = (d, i) => asset(`staff/cap/${d === "p" ? "phone" : "tablet"}/${shots[i].file}.jpg`);

// A plain black iPhone with a titanium edge and the Dynamic Island, or an iPad.
function device(d, i, x, y, w, scroll) {
  const [uw, uh] = U[d];
  if (d === "p") {
    const b = w * 0.03, s = (w - 2 * b) / uw, sh = uh * s;
    return `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${sh + 2 * b}px;box-sizing:border-box;padding:${b}px;border-radius:${w * 0.16}px;background:#151312;box-shadow:inset 0 0 0 ${w * 0.006}px #6E6862,0 0 0 ${w * 0.007}px #3A3633,0 40px 70px -24px rgba(74,74,74,.5)">`
      + `<div style="position:relative;width:100%;height:${sh}px;border-radius:${w * 0.13}px;overflow:hidden;background:#FAF7F2"><img src="${cap(d, i)}" alt="" style="position:absolute;left:0;top:0;width:100%">`
      + `<div style="position:absolute;left:50%;top:${11 * s}px;width:${126 * s}px;height:${37 * s}px;margin-left:${-63 * s}px;border-radius:${18.5 * s}px;background:#0B0A0A"></div></div></div>`;
  }
  const b = w * 0.022, s = (w - 2 * b) / uw, sh = (uh - scroll) * s;
  return `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${sh + 2 * b}px;box-sizing:border-box;padding:${b}px;border-radius:${w * 0.055}px;background:#151312;box-shadow:inset 0 0 0 ${w * 0.003}px #6E6862,0 0 0 ${w * 0.004}px #3A3633,0 50px 90px -30px rgba(74,74,74,.5)">`
    + `<div style="position:relative;width:100%;height:${sh}px;border-radius:${w * 0.035}px;overflow:hidden;background:#FAF7F2"><img src="${cap(d, i)}" alt="" style="position:absolute;left:0;top:${-scroll * s}px;width:100%"></div></div>`;
}

const circle = (cx, cy, r, color, o) => `<div style="position:absolute;left:${cx - r}px;top:${cy - r}px;width:${2 * r}px;height:${2 * r}px;border-radius:50%;background:${color};opacity:${o}"></div>`;
const photo = (cx, cy, r, img, pos, size) => `<div role="img" aria-label="" style="position:absolute;left:${cx - r}px;top:${cy - r}px;width:${2 * r}px;height:${2 * r}px;border-radius:50%;background:#C99A74 url(${asset(`staff/img/${img}.jpg`)}) ${pos} / ${size} no-repeat"></div>`;
const head = (x, y, w, text, size) => `<h1 style="position:absolute;left:${x}px;top:${y}px;width:${w}px;margin:0;font-family:'Oranienbaum',serif;font-weight:400;font-size:${size}px;line-height:.95;text-align:center;color:${B.plomo};text-wrap:balance">${text}</h1>`;
const rule = (cx, y, w, h) => `<div style="position:absolute;left:${cx - w / 2}px;top:${y}px;width:${w}px;height:${h}px;background:${B.palo}"></div>`;

// A piece of the device's screen lifted out of it, 1.15 × (1.08 where the card
// has little free space around it) with a soft shadow. rect is [x, y, w, h,
// radius] in the screen's own points.
function callout(d, i, x, y, w, rect, shift, label, scroll, z) {
  const p = d === "p", uw = U[d][0], b = w * (p ? 0.03 : 0.022), sc = (w - 2 * b) / uw;
  const [rx, ry, rw, rh, rr] = rect, cw = rw * sc * z, ch = rh * sc * z;
  const cx = x + b + (rx + rw / 2) * sc - cw / 2 + shift, cy = y + b + (ry - scroll + rh / 2) * sc - ch / 2;
  return `<div role="img" aria-label="${label}" style="position:absolute;left:${cx}px;top:${cy}px;width:${cw}px;height:${ch}px;border-radius:${rr * sc * z}px;background:#FAF7F2 url(${cap(d, i)}) ${-rx * sc * z}px ${-ry * sc * z}px / ${uw * sc * z}px auto no-repeat;box-shadow:0 ${28 * w / 432}px ${50 * w / 432}px ${-14 * w / 432}px rgba(74,74,74,.5),0 ${6 * w / 432}px ${14 * w / 432}px ${-6 * w / 432}px rgba(74,74,74,.3)"></div>`;
}
const CALL = [
  { p: [16, 168.2, 370, 181.5, 24], t: [429, 152.2, 389, 110.6, 24], label: "La próxima clase de Daniela" },
  { p: [8, 360, 386, 138, 20], t: [420, 391, 407, 140, 20], label: "Lucía Fernández y Valeria Quiroga, con Asistió y Faltó" },
  { p: [16, 176.5, 370, 53.5, 16], t: [96, 137, 640, 53, 16], label: "Buscador de clientas" },
  { p: [16, 205.2, 370, 137.5, 24], t: [409, 155.1, 409, 137.7, 24], label: "Paquete de 8 clases, con sus clases disponibles" },
  { p: [16, 179.1, 370, 145.7, 24], t: [16, 141.3, 802, 145.4, 24], label: "Tu código: DANIELA", z: 1.08 },
];

// Per frame: the render, its circle [cx, cy, r] and the device. Phone: the
// device on one side, the callout sticking out toward the render. Tablet: the
// iPad large and cropped around the callout's part of the screen. Frame 1
// shows the reception desk of page 9, below the wall logo and left of the
// restroom doors (343a).
const FRAMES = {
  p: [
    { devRight: false, dy: 470, img: "recepcion", c: [390, 800, 440], pos: "-1412px -862px", size: "auto 200%" },
    { devRight: true, dy: 330, img: "reformers", c: [170, 730, 470], pos: "78% 50%", size: "auto 100%" },
    { devRight: false, dy: 330, img: "casilleros", c: [370, 730, 470], pos: "30% 50%", size: "auto 100%" },
    { devRight: true, dy: 330, img: "casilleros-shop", c: [170, 730, 470], pos: "0% 75%", size: "auto 130%" },
    { devRight: false, dy: 330, img: "recepcion", c: [370, 730, 470], pos: "0% 70%", size: "auto 135%" },
  ],
  t: [
    { dy: 690, img: "recepcion", c: [812, 1300, 700], pos: "-1952px -1348px", size: "auto 200%" },
    { dy: 470, dw: 1150, img: "reformers", c: [190, 1060, 640], pos: "30% 50%", size: "auto 100%" },
    { dy: 470, dw: 1150, img: "casilleros", c: [842, 1060, 640], pos: "30% 50%", size: "auto 100%" },
    { dy: 470, img: "casilleros-shop", c: [190, 1060, 640], pos: "0% 50%", size: "auto 100%" },
    { dy: 470, dw: 1000, img: "recepcion", c: [842, 1060, 640], pos: "0% 50%", size: "auto 100%" },
  ],
};

// The five frames side by side as one strip W × H. H is the target's height at
// board width.
function strip(d, W, H) {
  const p = d === "p", k = p ? 1 : 1.733;
  const frame = (i, inner) => `<div style="position:absolute;left:${i * W}px;top:0;width:${W}px;height:${H}px;overflow:hidden">${inner}</div>`;
  const HS = 67 * k, HY = 52 * k, RY = HY + 2 * HS * 0.95 + 18 * k, RW = 80 * k, RH = 1.5 * k;
  // The layout is drawn for 9:16 on the phone and 3:4 on the tablet. A taller
  // size keeps the headlines where they are and moves everything under them
  // down by half the extra height.
  const ex = (H - (p ? 960 : 1376)) / 2;
  let s = circle(2 * W, RY + 70 * k + ex, 52 * k, B.empolvado, 0.35) + circle(4 * W, RY + 110 * k + ex, 44 * k, B.arena, 0.45);
  FRAMES[d].forEach((f, i) => {
    const r = CALL[i][d], scroll = p ? 0 : TSCROLL;
    let top;
    if (i === 0) {
      const LW = p ? 240 : 420, LY = p ? 40 : 70, hy = LY + (LW * 565) / 1312 + 20 * k, ry = hy + 2 * HS * 0.95 + 16 * k;
      top = `<img src="${asset("img/emma-logo-color.png")}" alt="Emma Pilates Studio" style="position:absolute;left:${(W - LW) / 2}px;top:${LY}px;width:${LW}px">`
        + head(20 * k, hy, W - 40 * k, shots[0].head, HS) + rule(W / 2, ry, RW, RH)
        + `<p style="position:absolute;left:${30 * k}px;top:${ry + 16 * k}px;width:${W - 60 * k}px;margin:0;font-family:'Fira Sans',sans-serif;font-weight:400;font-size:${19 * k}px;line-height:1.3;text-align:center;color:${B.plomo};text-wrap:balance">${SUB}</p>`;
    } else top = head(30 * k, HY, W - 60 * k, shots[i].head, HS) + rule(W / 2, RY, RW, RH);
    let dw, dx, shift;
    if (p) { dw = 432; dx = f.devRight ? W - dw - 24 : 24; shift = f.devRight ? -34 : 34; }
    else { dw = f.dw || 1500; const b = dw * 0.022, sc = (dw - 2 * b) / 834; dx = W / 2 - (b + (r[0] + r[2] / 2) * sc); shift = 0; }
    s += frame(i, photo(f.c[0], f.c[1] + ex, f.c[2], f.img, f.pos, f.size) + top
      + device(d, i, dx, f.dy + ex, dw, scroll)
      + callout(d, i, dx, f.dy + ex, dw, r, shift, CALL[i].label, scroll, CALL[i].z || 1.15));
  });
  return s;
}

function shotHtml(target, i) {
  const W = target.device === "p" ? 540 : 1032, k = target.width / W, H = target.height / k;
  return page(target.width, target.height, `<div style="position:absolute;left:0;top:0;width:${W}px;height:${H}px;transform-origin:0 0;transform:scale(${k});overflow:hidden;background:${B.marfil}" aria-label="${shots[i].head}"><div style="position:absolute;left:${-i * W}px;top:0;width:${5 * W}px;height:${H}px">${strip(target.device, W, H)}</div></div>`);
}

// The App Store header board, 1920 × 823 CSS px (drawn at 3840 × 1646). The
// iPhone shows its centred 1290 × 830 (645 × 415 here); Play's 1024 × 500 is
// that band scaled to fill. The logo sits on the axis of the centre arch.
const AW = 1920, AH = 823, LR = 565 / 1312, WARM = "74,62,56";
const glow = (cx, cy, w, h, a1, a2) => `<div style="position:absolute;left:${cx - w / 2}px;top:${cy - h / 2}px;width:${w}px;height:${h}px;background:radial-gradient(closest-side,rgba(${WARM},${a1}),rgba(${WARM},${a2}) 58%,rgba(${WARM},0))"></div>`;
function brandBoard() {
  const lw = 440, lh = lw * LR, cy = 468, lx = AW / 2 - lw / 2, ly = cy - lh / 2, s = lw / 1312;
  // «PILATES STUDIO» as in the client header (342p); «EQUIPO» under the logo
  // in the same letter, wider tracked.
  const fsz = (21 * s * 1.6) / 0.69, dcx = lx + 654 * s, dcy = ly + 120 * s, ey = ly + lh + 6;
  const line = (text, x, y, w, track, label) => `<div aria-label="${label}" style="position:absolute;left:${x}px;width:${w}px;top:${y.toFixed(2)}px;height:${fsz.toFixed(2)}px;text-align:center;font:500 ${fsz.toFixed(2)}px/1 'Fira Sans',sans-serif;letter-spacing:${track}em;text-indent:${track}em;color:${B.marfil};white-space:nowrap">${text}</div>`;
  return `<div style="position:absolute;inset:0;background:#FAF7F2"></div>`
    + `<div role="img" aria-label="Arcos iluminados de la sala de reformers" style="position:absolute;inset:0;background:url(${asset("staff/img/arcos-frente.jpg")}) center / 100% 100% no-repeat"></div>`
    + `<div style="position:absolute;inset:0;background:rgba(${WARM},.12)"></div>`
    + `<div style="position:absolute;left:0;right:0;top:0;height:42%;background:linear-gradient(180deg,rgba(${WARM},.5) 0%,rgba(${WARM},.42) 58%,rgba(${WARM},0) 100%)"></div>`
    + `<div style="position:absolute;left:0;right:0;bottom:0;height:62%;background:linear-gradient(180deg,rgba(${WARM},0) 0%,rgba(${WARM},.42) 60%,rgba(${WARM},.62) 100%)"></div>`
    + glow(AW / 2, cy, lw * 2, lw * 1.24, 0.55, 0.34) + glow(dcx, dcy, fsz * 16, fsz * 3.4, 0.72, 0.42) + glow(AW / 2, ey + fsz / 2, fsz * 11, fsz * 3.2, 0.7, 0.4)
    + `<img src="${asset("img/emma-logo-marfil-lineas-sin-descriptor.png")}" alt="" style="position:absolute;left:${lx}px;top:${ly}px;width:${lw}px">`
    + line("PILATES STUDIO", dcx - 300, dcy - fsz * 0.535, 600, 0.22, "Emma Pilates Studio")
    + line("EQUIPO", AW / 2 - 200, ey, 400, 0.42, "Equipo");
}
const headerHtml = () => page(3840, 1646, `<div style="position:absolute;left:0;top:0;width:${AW}px;height:${AH}px;transform-origin:0 0;transform:scale(2);overflow:hidden">${brandBoard()}</div>`);
function featureHtml() {
  const k = 500 / 415, ccy = 204 + 415 / 2;
  return page(1024, 500, `<div style="position:absolute;left:0;top:0;width:${AW}px;height:${AH}px;transform-origin:0 0;transform:translate(${512 - (AW / 2) * k}px,${250 - ccy * k}px) scale(${k});overflow:hidden">${brandBoard()}</div>`);
}

const page = (w, h, body) => `<!doctype html><html lang="es"><head><meta charset="utf-8">${FONTS}<style>html,body{margin:0;width:${w}px;height:${h}px;overflow:hidden;background:${B.marfil}}body{position:relative}</style></head><body>${body}</body></html>`;

const only = process.argv[2];
const tmp = mkdtempSync(path.join(tmpdir(), "emma-store-"));
const browser = await chromium.launch();
try {
  const shoot = async (html, width, height, file) => {
    mkdirSync(path.dirname(file), { recursive: true });
    const pageFile = path.join(tmp, "page.html");
    writeFileSync(pageFile, html);
    const tab = await browser.newPage({ viewport: { width, height } });
    await tab.goto(pathToFileURL(pageFile).href, { waitUntil: "networkidle" });
    await tab.evaluate(() => document.fonts.ready);
    await tab.screenshot({ path: file });
    await tab.close();
  };
  if (only !== "brand") {
    for (const target of targets) {
      for (const [i, shot] of shots.entries()) {
        await shoot(shotHtml(target, i), target.width, target.height, path.join(graphics, target.out, "staff", `${shot.file}.png`));
      }
    }
  }
  if (only !== "shots") {
    await shoot(featureHtml(), 1024, 500, path.join(graphics, "play/staff/feature-graphic.png"));
    await shoot(headerHtml(), 3840, 1646, path.join(graphics, "apple/header/staff/header.png"));
  }
} finally {
  await browser.close();
  rmSync(tmp, { recursive: true, force: true });
}
console.log("staff store graphics written to docs/store/graphics/");
