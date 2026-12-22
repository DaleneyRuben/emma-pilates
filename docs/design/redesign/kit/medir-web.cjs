// Measures the web boards a build wrote: the natural height of each board (written to heights.json beside this file, which page()
// reads on the next build) and any text cut by its box. Usage: node medir-web.cjs <build dir>/project [--png <dir>] [--solo <regexp of file names>]
// Renders without the design tool's runtime: the markup inside <x-dc> is plain HTML with inline styles.
const fs = require('fs'); const path = require('path');
const pnpm = process.env.PNPM_DIR || path.join(__dirname, '../../../../node_modules/.pnpm'); // PNPM_DIR: the main checkout's, from a worktree without an install
const pw = fs.readdirSync(pnpm).filter((d) => /^playwright@\d/.test(d)).sort().pop();
const { chromium } = require(path.join(pnpm, pw, 'node_modules/playwright'));
const dir = process.argv[2]; const png = process.argv.includes('--png') ? process.argv[process.argv.indexOf('--png') + 1] : null;
const out = path.join(__dirname, process.env.MARCA_WEB === '1' ? '../boards/web/heights-marca.json' : '../boards/web/heights.json');
(async () => {
  const H = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, 'utf8')) : {};
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const tmp = path.join(dir, '_medir.html'); let cut = 0;
  const solo = process.argv.includes('--solo') ? new RegExp(process.argv[process.argv.indexOf('--solo') + 1]) : null;
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.dc.html') && (!solo || solo.test(x))).sort()) {
    const html = fs.readFileSync(path.join(dir, f), 'utf8').replace('<script src="./support.js"></script>', '').replace(/<script type="text\/x-dc"[\s\S]*?<\/script>/, '');
    fs.writeFileSync(tmp, html); await p.goto(`file://${tmp}`); await p.waitForTimeout(250);
    const r = await p.evaluate(() => {
      const root = document.querySelector('[data-c=pantalla]'); const inner = root.querySelector(':scope > div');
      const fixed = !!root.querySelector('[data-c=velo]') && !root.querySelector('[data-c=panel-lateral]');
      inner.style.minHeight = '0'; const need = Math.ceil(inner.getBoundingClientRect().height); inner.style.minHeight = '';
      const clipped = [...root.querySelectorAll('span,div,a,h1,h2,label,button')].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible' && !e.closest('[data-c=tarjeta-principal],[data-asoma]') && e.children.length === 0).map((e) => e.textContent.trim().slice(0, 40));
      return { need, fixed, clipped };
    });
    if (!r.fixed) H[f] = Math.max(r.need, f.includes('-cel') ? 844 : 900);
    if (r.clipped.length) { cut += 1; console.log(`${f}: cortado → ${r.clipped.join(' | ')}`); }
    if (png) { fs.mkdirSync(png, { recursive: true }); await (await p.$('[data-c=pantalla]')).screenshot({ path: path.join(png, f.replace('.dc.html', '.png')) }); }
  }
  fs.rmSync(tmp); await b.close();
  fs.writeFileSync(out, `${JSON.stringify(Object.fromEntries(Object.entries(H).sort()), null, 1)}\n`);
  console.log(`medidos; ${cut} con texto cortado`);
})();
