// The app icons the owner picked on 2026-12-11 from the Claude Design canvas
// «Emma Pilates · Gráficas de tienda e icono»: client «C2» (a soft light from
// white through rosa 100 to rubor, a larger emblem in rosa profundo, no ring;
// it replaced «C5» the same day) and staff «S4» (a soft palo de
// rosa gradient, a rubor ring, the emblem in crema). They replace the
// gradient client icon and the grey staff icon in the next native release.
//
//   node scripts/store-graphics/icons.mjs [client|staff]
//
// The emblem comes from the client app's android-icon-monochrome.png (white
// with alpha; the staff one carries its old ring), recoloured through a CSS
// mask. Writes icon.png (1024, no alpha),
// store-icon-512.png, favicon.png (48) and the Android adaptive foreground
// and background (1024) to apps/<app>-mobile/assets/. The monochrome layer
// and the staging icons are left as they are. Playwright comes from the admin
// web.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "../..");
const require = createRequire(path.join(root, "apps/admin-web/package.json"));
const { chromium } = require("@playwright/test");

const rosa = { white: "#FFFBFB", 100: "#F9E7DF", rubor: "#E7CCBF", palo: "#B78380", profundo: "#93615D", crema: "#F9F4F2" };

// Per app: the ground, the ring (none for the client), the emblem colour and
// how large the emblem is drawn (mask size, of the icon).
const icons = {
  client: {
    ground: `linear-gradient(180deg, ${rosa.white} 0%, ${rosa[100]} 50%, ${rosa.rubor} 100%)`,
    ring: null,
    emblem: rosa.profundo,
    emblemSize: "150%",
  },
  staff: { ground: `linear-gradient(180deg, ${rosa.palo}, #A5736F)`, ring: rosa.rubor, emblem: rosa.crema, emblemSize: "124%" },
};

// Android shows only the centred 72 of 108 dp of an adaptive layer, inside a
// circle or squircle, so the foreground draws the whole icon at that scale.
const adaptiveScale = 72 / 108;

const dataUri = (file) => `data:image/png;base64,${readFileSync(file).toString("base64")}`;

// One icon at `size` px. `ground: false` leaves the ground transparent (the
// adaptive foreground); `scale` shrinks the ring and emblem around the centre.
function iconHtml({ size, ground, ring, emblem, emblemSize, mask, scale = 1, withGround = true }) {
  const k = size / 200;
  const art = size * scale;
  const offset = (size - art) / 2;
  return `<!doctype html><html><head><style>
  html, body { margin: 0; }
  body { width: ${size}px; height: ${size}px; position: relative; overflow: hidden; background: ${withGround ? ground : "transparent"}; }
  .art { position: absolute; left: ${offset}px; top: ${offset}px; width: ${art}px; height: ${art}px; }
  .ring { position: absolute; left: 7%; top: 7%; width: 86%; height: 86%; box-sizing: border-box; border-radius: 50%; border: ${(2.5 * k * scale).toFixed(2)}px solid ${ring}; }
  .emblem { position: absolute; inset: 0; background: ${emblem}; -webkit-mask: url(${mask}) center / ${emblemSize} no-repeat; mask: url(${mask}) center / ${emblemSize} no-repeat; }
  </style></head><body><div class="art">${ring ? '<div class="ring"></div>' : ""}<div class="emblem"></div></div></body></html>`;
}

const only = process.argv.slice(2).find((arg) => arg in icons);

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const shoot = async (html, size, file, alpha) => {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(html, { waitUntil: "load" });
    await page.screenshot({ path: file, omitBackground: alpha });
  };
  for (const [app, look] of Object.entries(icons)) {
    if (only !== undefined && only !== app) continue;
    const assets = path.join(root, "apps", `${app}-mobile`, "assets");
    const mask = dataUri(path.join(root, "apps/client-mobile/assets/android-icon-monochrome.png"));
    const icon = (size) => iconHtml({ size, mask, ...look });
    await shoot(icon(1024), 1024, path.join(assets, "icon.png"), false);
    await shoot(icon(512), 512, path.join(assets, "store-icon-512.png"), false);
    await shoot(icon(48), 48, path.join(assets, "favicon.png"), false);
    await shoot(
      iconHtml({ size: 1024, mask, ...look, scale: adaptiveScale, withGround: false }),
      1024,
      path.join(assets, "android-icon-foreground.png"),
      true,
    );
    await shoot(`<!doctype html><html><body style="margin:0;width:1024px;height:1024px;background:${look.ground}"></body></html>`, 1024, path.join(assets, "android-icon-background.png"), false);
  }
} finally {
  await browser.close();
}
console.log("app icons written to apps/{client,staff}-mobile/assets/");
