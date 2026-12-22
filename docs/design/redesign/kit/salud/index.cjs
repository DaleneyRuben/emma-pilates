// Follow-ups 347 and 348: draws the health pause boards, and the next plan of the 15-day pause, into <design>, after marca.cjs has converted the approved ones.
const fs = require('fs'); const path = require('path');
// 348 (owner, 2026-12-22): one word for it in every board, «próximo plan». File names keep the old one.
const PROXIMO = [[/Plan siguiente/g, 'Próximo plan'], [/Siguiente plan/g, 'Próximo plan'], [/plan siguiente/g, 'próximo plan'], [/con el siguiente ya pagado/g, 'con el próximo ya pagado']];
const unaPalabra = (dir) => { for (const d of ['client/phone', 'client/tablet', 'staff/phone', 'staff/tablet']) for (const x of fs.readdirSync(path.join(dir, d)).filter((n) => n.endsWith('.dc.html'))) { const file = path.join(dir, d, x); const s = fs.readFileSync(file, 'utf8'); const t = PROXIMO.reduce((a, [b, c]) => a.replace(b, c), s); if (t !== s) fs.writeFileSync(file, t); } };
// 348: the next plan no longer blocks or shortens a pause. C12h3 is drawn from C12h, so they leave at the end.
const RETIRADOS = ['client/phone/C12h-mi-plan-no-se-puede-congelar', 'client/phone/C12i4-congelar-plan-plan-siguiente-en-cola', 'client/phone/C12j3-congelar-plan-siguiente-al-dia-siguiente', 'client/tablet/12Tj3-congelar-plan-siguiente-al-dia-siguiente'];
const dibujar = (dir) => { const files = [...require('./equipo.cjs')(dir), ...require('./clienta.cjs')(dir), ...require('./siguiente.cjs')(dir)]; unaPalabra(dir); RETIRADOS.forEach((x) => fs.unlinkSync(path.join(dir, `${x}.dc.html`))); return files; };
module.exports = { dibujar };
