// The Emma Pilates Staff store graphics for Google Play and the App Store in
// «Rosa Emma» (owner, 2026-11-21): rosa 100 ground, the label on a white pill,
// a Lora title in rosa 600, and the real screen in a rosa 600 frame under it.
// No price or launch discount on any image: the offer is temporary. The client
// app's graphics are in the Brand Book look since 2026-12-18 and come from
// brand-book.mjs.
//
//   node scripts/store-graphics/render.mjs [staff] [header|brand]
//
// Reads the raw captures in docs/store/graphics/raw/ and writes every size
// to docs/store/graphics/{play,apple}/<device>/<app>/, and the App Store
// product page header to docs/store/graphics/apple/header/<app>/. With
// `header` it writes only the headers; with `brand`, the headers and the Play
// feature graphics. Playwright comes from the admin web.
import { createRequire } from "node:module";
import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { apps } from "./copy.mjs";
import { featureHtml, headerHtml, shotHtml } from "./templates.mjs";

const root = path.resolve(import.meta.dirname, "../..");
const require = createRequire(path.join(root, "apps/admin-web/package.json"));
const { chromium } = require("@playwright/test");
// The app fonts, from the mobile packages that ship them.
const fontRequire = createRequire(path.join(root, "packages/mobile-core/package.json"));

const graphics = path.join(root, "docs/store/graphics");
// Fonts go in as data URIs: a page set from a string may not load file URLs.
const fontUri = (pkg, file) =>
  `data:font/ttf;base64,${readFileSync(
    path.join(path.dirname(fontRequire.resolve(`@expo-google-fonts/${pkg}/package.json`)), file.split("_").pop().replace(".ttf", ""), file),
  ).toString("base64")}`;
const fonts = {
  lora: (name) => fontUri("lora", `Lora_${name}.ttf`),
  work: (name) => fontUri("work-sans", `WorkSans_${name}.ttf`),
};

// Each target: the store folder, the device frame and the size in pixels.
// Play: phone 9:16, tablet 9:16. Apple: iPhone 6.3" (the size App Store
// Connect requires since 2026), iPhone 6.9" and iPad 13".
const targets = [
  { out: "play/phone", device: "phone", width: 1080, height: 1920 },
  { out: "play/tablet", device: "tablet", width: 1440, height: 2560 },
  { out: "apple/iphone-6.3", device: "phone", width: 1206, height: 2622 },
  { out: "apple/iphone-6.9", device: "phone", width: 1320, height: 2868 },
  { out: "apple/ipad-13", device: "tablet", width: 2064, height: 2752 },
];

// Apple's product page header: 21:9, PNG with no alpha channel.
const header = { width: 3840, height: 1646 };

const args = process.argv.slice(2);
const only = args.find((arg) => arg in apps);
const headersOnly = args.includes("header");
const brandOnly = args.includes("brand");

const dataUri = (file) => `data:image/png;base64,${readFileSync(file).toString("base64")}`;

// The logo file is olive lines over a faint warm disc, both semi-transparent.
// A flat recolour left the figure washed out, so logo «B» (owner,
// 2026-12-11) maps the warm disc to rosa 400 (arcilla) and everything else to
// rosa 600, raising each one's opacity so the silhouette reads.
async function brandLogo(page, file) {
  await page.setContent("<!doctype html><html><body></body></html>");
  return page.evaluate(async (src) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const canvas = Object.assign(document.createElement("canvas"), { width: img.width, height: img.height });
    const context = canvas.getContext("2d");
    context.drawImage(img, 0, 0);
    const data = context.getImageData(0, 0, img.width, img.height);
    const px = data.data;
    for (let i = 0; i < px.length; i += 4) {
      const [r, g, , a] = [px[i], px[i + 1], px[i + 2], px[i + 3]];
      if (a === 0) continue;
      const disc = r > 70 && r > g * 2.2 && a < 110;
      const [nr, ng, nb, boost] = disc ? [0xcd, 0xa6, 0x97, 2.6] : [0x93, 0x61, 0x5d, 1.5];
      px.set([nr, ng, nb, Math.min(255, Math.round(a * boost))], i);
    }
    context.putImageData(data, 0, 0);
    return canvas.toDataURL("image/png");
  }, dataUri(file));
}

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const shoot = async (html, width, height, file) => {
    mkdirSync(path.dirname(file), { recursive: true });
    await page.setViewportSize({ width, height });
    await page.setContent(html, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: file });
  };
  for (const [app, copy] of Object.entries(apps)) {
    if (only !== undefined && only !== app) continue;
    const brand = { label: copy.brand.label, logo: { src: await brandLogo(page, path.join(root, copy.brand.logo)) }, fonts };
    await shoot(
      headerHtml({ ...brand, ...header }),
      header.width,
      header.height,
      path.join(graphics, "apple", "header", app, "header.png"),
    );
    if (headersOnly) continue;
    if (brandOnly) {
      await shoot(featureHtml(brand), 1024, 500, path.join(graphics, "play", app, "feature-graphic.png"));
      continue;
    }
    for (const target of targets) {
      for (const shot of copy.shots) {
        const screen = dataUri(path.join(graphics, "raw", app, target.device, `${shot.file}.png`));
        const html = shotHtml({ ...shot, ...target, screen, fonts });
        await shoot(html, target.width, target.height, path.join(graphics, target.out, app, `${shot.file}.png`));
      }
    }
    await shoot(featureHtml(brand), 1024, 500, path.join(graphics, "play", app, "feature-graphic.png"));
  }
} finally {
  await browser.close();
}
console.log(`store graphics written to docs/store/graphics/${headersOnly ? "apple/header" : "{play,apple}"}`);
