// Follow-ups 347 and 348: draws the health pause boards, and the next plan of the 15-day pause, into <design>, after marca.cjs has converted the approved ones.
// Usage alone: node index.cjs <design dir>
const design = process.argv[2];
const dibujar = (dir) => [...require('./equipo.cjs')(dir), ...require('./clienta.cjs')(dir), ...require('./siguiente.cjs')(dir)];
if (require.main === module) console.log(`${dibujar(design).length} health pause boards`);
module.exports = { dibujar };
