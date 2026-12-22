// Follow-up 347: draws the health pause boards into <design>, after marca.cjs has converted the approved ones.
// Usage alone: node index.cjs <design dir>
const design = process.argv[2];
const dibujar = (dir) => [...require('./equipo.cjs')(dir), ...require('./clienta.cjs')(dir)];
if (require.main === module) console.log(`${dibujar(design).length} health pause boards`);
module.exports = { dibujar };
