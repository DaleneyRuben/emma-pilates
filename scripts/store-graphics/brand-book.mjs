// The Emma Pilates (client) store graphics in the Brand Book look, approved by
// the owner on 2026-12-18: the screenshots of design follow-up 342i and the
// Play feature graphic and App Store header of follow-up 342p
// (docs/design/prompts/followups/342i-*.md and 342p-*.md).
//
//   node scripts/store-graphics/brand-book.mjs [shots|brand]
//
// Screenshots: a Marfil ground, Oranienbaum headlines in Plomo cálido with a
// Palo de rosa rule, the colour logo on the first frame, the architect's
// renders in large circles, soft Arena and Rosa empolvado circles across the
// frame edges, a plain black iPhone or iPad with the real screen and one piece
// of it lifted out as a callout. Feature graphic and header: the reformer room
// render under a warm shade, the line-only Marfil logo and «PILATES STUDIO»
// re-set above «Emma» in Fira Sans Medium.
//
// Each store size is laid out at its own aspect ratio (the board is 540 CSS px
// wide on the phone and 1032 on the tablet, and as tall as the size needs),
// then scaled so the PNG comes out at the store's exact pixel size. No image
// shows a price or the launch discount. The Staff graphics are not made here:
// they stay with render.mjs.
//
// Sources, in scripts/store-graphics/brand-book/: the app screens (cap/), the
// architect's renders and the logo files (img/). The fonts come from Google
// Fonts, so the script needs network access. Playwright comes from the admin
// web. The renders are the architect's (Núcleo Diseño Interior), used with
// written permission (2026-12-18). No higher-resolution originals exist: the
// img/ files are the images embedded in the presentation PDF (about 1700 ×
// 900), upscaled with Lanczos and a light unsharp mask; arcos-hd.jpg is 4800
// wide so the 3840 header is not scaled up again by the browser.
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

// The five frames, in store order: the file name and the headline.
const shots = [
  { file: "1-espacio", head: "Tu espacio de calma en La Paz" },
  { file: "2-reservar", head: "Reserva tu clase en segundos", cap: "reservar" },
  { file: "3-clase", head: "Mat, Barre, Prenatal y 60+", cap: "clase" },
  { file: "4-inicio", head: "Tu próxima clase, a la vista", cap: "inicio" },
  { file: "5-invita", head: "Muévete junto a tus amigas", cap: "invita" },
];
const SUB = "Reserva, paga y sigue tu plan desde tu celular";

// Each target: the store folder, the device and the size in pixels. Play:
// phone and tablet 9:16. Apple: iPhone 6.3" (the size App Store Connect
// requires), iPhone 6.9" and iPad 13" (3:4).
const targets = [
  { out: "play/phone", device: "p", width: 1080, height: 1920 },
  { out: "play/tablet", device: "t", width: 1440, height: 2560 },
  { out: "apple/iphone-6.3", device: "p", width: 1206, height: 2622 },
  { out: "apple/iphone-6.9", device: "p", width: 1320, height: 2868 },
  { out: "apple/ipad-13", device: "t", width: 2064, height: 2752 },
];

const ICONS = `<svg width="54" height="13" viewBox="0 0 54 13" aria-hidden="true" style="display:block"><g fill="#1F1B1A"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="6" width="3" height="6" rx="1"/><rect x="10" y="3.5" width="3" height="8.5" rx="1"/><rect x="15" y="1" width="3" height="11" rx="1"/><path d="M27 3.2a9 9 0 0 1 6.4 2.6l1.2-1.2A10.7 10.7 0 0 0 27 1.5a10.7 10.7 0 0 0-7.6 3.1l1.2 1.2A9 9 0 0 1 27 3.2zm0 3.3a5.7 5.7 0 0 1 4 1.6l1.2-1.2A7.4 7.4 0 0 0 27 4.8a7.4 7.4 0 0 0-5.2 2.1L23 8.1a5.7 5.7 0 0 1 4-1.6zm0 3.3a2.4 2.4 0 0 1 1.7.7L27 12.2l-1.7-1.7a2.4 2.4 0 0 1 1.7-.7z"/><rect x="38.5" y="1.5" width="13" height="9" rx="2.6" fill="none" stroke="#1F1B1A" stroke-opacity=".45"/><rect x="40" y="3" width="10" height="6" rx="1.5"/><rect x="52.3" y="4.5" width="1.4" height="3" rx=".7" fill-opacity=".45"/></g></svg>`;
const cap = (d, name) => asset(`cap/${d === "p" ? "phone" : "tablet"}/${name}.jpg`);

// A plain black iPhone with a titanium edge and the Dynamic Island, or an
// iPad: the real screen from its top (the iPad's scrolled by `scroll` points).
function device(d, name, x, y, w, scroll = 0) {
  if (d === "p") {
    const b = w * 0.03, s = (w - 2 * b) / 390, sh = 844 * s;
    return `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${sh + 2 * b}px;box-sizing:border-box;padding:${b}px;border-radius:${w * 0.16}px;background:#151312;box-shadow:inset 0 0 0 ${w * 0.006}px #6E6862,0 0 0 ${w * 0.007}px #3A3633,0 40px 70px -24px rgba(74,74,74,.5)">`
      + `<div style="position:relative;width:100%;height:${sh}px;border-radius:${w * 0.13}px;overflow:hidden;background:#FEF6F2"><img src="${cap(d, name)}" alt="" style="position:absolute;left:0;top:0;width:100%">`
      + `<div style="position:absolute;left:0;right:0;top:0;height:${54 * s}px;display:flex;align-items:center;justify-content:space-between;padding:0 ${30 * s}px 0 ${44 * s}px;box-sizing:border-box"><span style="font-family:-apple-system,'SF Pro Text','Fira Sans',sans-serif;font-weight:600;font-size:${16 * s}px;color:#1F1B1A">9:41</span><span style="transform:scale(${s});transform-origin:100% 50%">${ICONS}</span></div>`
      + `<div style="position:absolute;left:50%;top:${11 * s}px;width:${122 * s}px;height:${36 * s}px;margin-left:${-61 * s}px;border-radius:${18 * s}px;background:#0B0A0A"></div></div></div>`;
  }
  const b = w * 0.022, s = (w - 2 * b) / 834, sh = 1194 * s;
  return `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${sh + 2 * b}px;box-sizing:border-box;padding:${b}px;border-radius:${w * 0.055}px;background:#151312;box-shadow:inset 0 0 0 ${w * 0.003}px #6E6862,0 0 0 ${w * 0.004}px #3A3633,0 50px 90px -30px rgba(74,74,74,.5)">`
    + `<div style="position:relative;width:100%;height:${sh}px;border-radius:${w * 0.035}px;overflow:hidden;background:#FEF6F2"><img src="${cap(d, name)}" alt="" style="position:absolute;left:0;top:${-scroll * s}px;width:100%"></div></div>`;
}

const circle = (cx, cy, r, color, o) => `<div style="position:absolute;left:${cx - r}px;top:${cy - r}px;width:${2 * r}px;height:${2 * r}px;border-radius:50%;background:${color};opacity:${o}"></div>`;
const photo = (cx, cy, r, img, pos, size) => `<div role="img" aria-label="" style="position:absolute;left:${cx - r}px;top:${cy - r}px;width:${2 * r}px;height:${2 * r}px;border-radius:50%;background:#C99A74 url(${asset(`img/${img}.jpg`)}) ${pos} / ${size} no-repeat"></div>`;
const head = (x, y, w, text, size) => `<h1 style="position:absolute;left:${x}px;top:${y}px;width:${w}px;margin:0;font-family:'Oranienbaum',serif;font-weight:400;font-size:${size}px;line-height:.95;text-align:center;color:${B.plomo};text-wrap:balance">${text}</h1>`;
const rule = (cx, y, w, h) => `<div style="position:absolute;left:${cx - w / 2}px;top:${y}px;width:${w}px;height:${h}px;background:${B.palo}"></div>`;

// A piece of the device's screen lifted out of it, 1.15 × (1.08 where the card
// has little free space above and below) with a soft shadow. rect is
// [x, y, w, h, radius] in the screen's own points.
function callout(d, name, x, y, w, rect, shift, label, scroll, z) {
  const p = d === "p", U = p ? 390 : 834, b = w * (p ? 0.03 : 0.022), sc = (w - 2 * b) / U;
  const [rx, ry, rw, rh, rr] = rect, cw = rw * sc * z, ch = rh * sc * z;
  const cx = x + b + (rx + rw / 2) * sc - cw / 2 + shift, cy = y + b + (ry - scroll + rh / 2) * sc - ch / 2;
  return `<div role="img" aria-label="${label}" style="position:absolute;left:${cx}px;top:${cy}px;width:${cw}px;height:${ch}px;border-radius:${rr * sc * z}px;background:#FEF6F2 url(${cap(d, name)}) ${-rx * sc * z}px ${-ry * sc * z}px / ${U * sc * z}px auto no-repeat;box-shadow:0 ${28 * w / 432}px ${50 * w / 432}px ${-14 * w / 432}px rgba(74,74,74,.5),0 ${6 * w / 432}px ${14 * w / 432}px ${-6 * w / 432}px rgba(74,74,74,.3)"></div>`;
}
const CALL = {
  reservar: { p: [14, 172, 362, 110, 18], t: [30, 148, 378, 122, 18], label: "Días de la semana y filtros Todas, Mat, Barre, Prenatal y 60+" },
  clase: { p: [16, 112.7, 358, 168, 18], t: [416, 181, 394, 139, 20], label: "Martes 1 de diciembre, 11:00, Mat, 50 minutos" },
  inicio: { p: [16, 166, 358, 196, 18], t: [32, 163, 399, 182, 20], label: "Tu próxima clase: lunes 30, 09:00, Barre", z: 1.08 },
  invita: { p: [16, 155, 358, 223, 20], t: [32, 143, 377, 222, 20], label: "Tu código: GILIAN", z: 1.08 },
};

// The five frames side by side as one strip W × H, so the soft circles can
// cross from one frame into the next. H is the target's height at board width.
function strip(d, W, H) {
  const p = d === "p", k = p ? 1 : 1.733;
  const frame = (i, inner) => `<div style="position:absolute;left:${i * W}px;top:0;width:${W}px;height:${H}px;overflow:hidden">${inner}</div>`;
  const HS = 67 * k, HY = 52 * k, RY = HY + 2 * HS * 0.95 + 18 * k, RW = 80 * k, RH = 1.5 * k;
  // The layout is drawn for 9:16 on the phone and 3:4 on the tablet. A taller
  // size keeps the headlines where they are and moves everything under them
  // down by half the extra height, so the device is cut at the same place in
  // its screen and the space above it grows a little.
  const dy = (H - (p ? 960 : 1376)) / 2;
  let s = circle(3 * W, RY + 70 * k + dy, 52 * k, B.empolvado, 0.35) + circle(4 * W, RY + 110 * k + dy, 44 * k, B.arena, 0.45);
  {
    const LW = p ? 300 : 520, LY = p ? 48 : 84, hy = LY + (LW * 565) / 1312 + 24 * k, ry = hy + 2 * HS * 0.95 + 18 * k;
    // The arches photo fills its circle down to the bottom edge: on a taller
    // size it grows around the middle of the part that shows.
    const [cx, r, x0, iw, ih] = p ? [290, 500, -150, 1000, 562] : [536, 900, -324, 1911, 1073];
    const top = (p ? ry + 76 : ry + 130) + dy, f = Math.max(1, (H - top + 4) / (ih + 6)), mid = W / 2 - (cx - r);
    const ph = [cx, top + r, r, `${mid - (mid - x0) * f}px ${6 * f}px`, `${iw * f}px ${ih * f}px`];
    s += frame(0, `<img src="${asset("img/emma-logo-color.png")}" alt="Emma Pilates Studio" style="position:absolute;left:${(W - LW) / 2}px;top:${LY}px;width:${LW}px">`
      + head(20 * k, hy, W - 40 * k, shots[0].head, HS) + rule(W / 2, ry, RW, RH)
      + `<p style="position:absolute;left:${30 * k}px;top:${ry + 16 * k}px;width:${W - 60 * k}px;margin:0;font-family:'Fira Sans',sans-serif;font-weight:400;font-size:${19 * k}px;line-height:1.3;text-align:center;color:${B.plomo}">${SUB}</p>`
      + photo(ph[0], ph[1], ph[2], "arcos", ph[3], ph[4]));
  }
  // Phone: the device on one side, the render circle large behind it, the
  // callout sticking out toward the render. Tablet: the iPad large and cropped
  // around the callout's part of the screen.
  const F = p
    ? [
        { devRight: false, dy: 330, img: "reformers", c: [W - 170, 730, 470], pos: "62% 40%", size: "auto 100%" },
        { devRight: true, dy: 570, img: "barre", c: [250, 790, 540], pos: "-100px -40px", size: "1300px 653px" },
        { devRight: false, dy: 330, img: "arcos", c: [W - 170, 730, 470], pos: "96% 62%", size: "auto 175%" },
        { devRight: true, dy: 330, img: "shop", c: [170, 730, 470], pos: "-140px 0px", size: "auto 100%" },
      ]
    : [
        { dy: 470, img: "reformers", c: [190, 1060, 640], pos: "40% 40%", size: "auto 100%" },
        { dy: 720, dw: 1300, scroll: 165, img: "barre", c: [W - 300, 1200, 820], pos: "-520px -70px", size: "2300px 1155px" },
        { dy: 470, img: "arcos", c: [190, 1060, 640], pos: "96% 62%", size: "auto 175%" },
        { dy: 470, img: "shop", c: [190, 1060, 640], pos: "-260px 0px", size: "auto 100%" },
      ];
  F.forEach((f, j) => {
    const i = j + 1, name = shots[i].cap, r = CALL[name][d];
    let dw, dx, shift;
    if (p) { dw = 432; dx = f.devRight ? W - dw - 24 : 24; shift = f.devRight ? -34 : 34; }
    else { dw = f.dw || 1500; const b = dw * 0.022, sc = (dw - 2 * b) / 834; dx = W / 2 - (b + (r[0] + r[2] / 2) * sc); shift = 0; }
    s += frame(i, head(30 * k, HY, W - 60 * k, shots[i].head, HS) + rule(W / 2, RY, RW, RH)
      + photo(f.c[0], f.c[1] + dy, f.c[2], f.img, f.pos, f.size)
      + device(d, name, dx, f.dy + dy, dw, f.scroll || 0)
      + callout(d, name, dx, f.dy + dy, dw, r, shift, CALL[name].label, f.scroll || 0, CALL[name].z || 1.15));
  });
  return s;
}

// The page for frame i of a target: the board at its CSS size, scaled to the
// target's pixel size.
function shotHtml(target, i) {
  const W = target.device === "p" ? 540 : 1032, k = target.width / W, H = target.height / k;
  return page(target.width, target.height, `<div style="position:absolute;left:0;top:0;width:${W}px;height:${H}px;transform-origin:0 0;transform:scale(${k});overflow:hidden;background:${B.marfil}" aria-label="${shots[i].head}"><div style="position:absolute;left:${-i * W}px;top:0;width:${5 * W}px;height:${H}px">${strip(target.device, W, H)}</div></div>`);
}

// The App Store header board, 1920 × 823 CSS px (drawn at 3840 × 1646). The
// iPhone shows its centred 1290 × 830 (645 × 415 here); Play's 1024 × 500 is
// that band scaled to fill.
const AW = 1920, AH = 823, LR = 565 / 1312, WARM = "74,62,56";
const glow = (cx, cy, w, h, a1, a2) => `<div style="position:absolute;left:${cx - w / 2}px;top:${cy - h / 2}px;width:${w}px;height:${h}px;background:radial-gradient(closest-side,rgba(${WARM},${a1}),rgba(${WARM},${a2}) 58%,rgba(${WARM},0))"></div>`;
function brandBoard() {
  const lw = 440, lh = lw * LR, cy = 478, lx = AW / 2 - lw / 2, ly = cy - lh / 2, s = lw / 1312;
  // In the 1312 × 565 logo the «E» swash ends at x 350, the «E» stroke at
  // x 284 and the figure's bun starts at x 958: with one «E» stroke of margin
  // each side the line fits in x 375–933, at 1.6 × the cap height of the
  // logo's own thin descriptor (removed from this file) and 0.22 em tracking.
  const fsz = (21 * s * 1.6) / 0.69, dcx = lx + 654 * s, dcy = ly + 120 * s;
  return `<div style="position:absolute;inset:0;background:#FAF7F2"></div>`
    + `<div role="img" aria-label="Sala de reformers con arcos iluminados" style="position:absolute;inset:0;background:url(${asset("img/arcos-hd.jpg")}) 88% 60% / 125% auto no-repeat"></div>`
    + `<div style="position:absolute;left:0;right:0;top:0;height:42%;background:linear-gradient(180deg,rgba(${WARM},.5) 0%,rgba(${WARM},.42) 58%,rgba(${WARM},0) 100%)"></div>`
    + `<div style="position:absolute;left:0;right:0;bottom:0;height:62%;background:linear-gradient(180deg,rgba(${WARM},0) 0%,rgba(${WARM},.42) 60%,rgba(${WARM},.62) 100%)"></div>`
    + glow(AW / 2, cy, lw * 2, lw * 1.24, 0.55, 0.34) + glow(dcx, dcy, fsz * 16, fsz * 3.4, 0.72, 0.42)
    + `<img src="${asset("img/emma-logo-marfil-lineas-sin-descriptor.png")}" alt="" style="position:absolute;left:${lx}px;top:${ly}px;width:${lw}px">`
    + `<div aria-label="Emma Pilates Studio" style="position:absolute;left:${dcx - 300}px;width:600px;top:${(dcy - fsz * 0.535).toFixed(2)}px;height:${fsz.toFixed(2)}px;text-align:center;font:500 ${fsz.toFixed(2)}px/1 'Fira Sans',sans-serif;letter-spacing:.22em;text-indent:.22em;color:${B.marfil};white-space:nowrap">PILATES STUDIO</div>`;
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
        await shoot(shotHtml(target, i), target.width, target.height, path.join(graphics, target.out, "client", `${shot.file}.png`));
      }
    }
  }
  if (only !== "shots") {
    await shoot(featureHtml(), 1024, 500, path.join(graphics, "play/client/feature-graphic.png"));
    await shoot(headerHtml(), 3840, 1646, path.join(graphics, "apple/header/client/header.png"));
  }
} finally {
  await browser.close();
  rmSync(tmp, { recursive: true, force: true });
}
console.log("client store graphics written to docs/store/graphics/");
