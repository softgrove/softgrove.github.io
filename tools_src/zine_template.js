// Builds the printable eight-page sheet (A4 and Letter) from the same page map as the 3D model.
// node tools_src/zine_template.js <outdir>  -> zine-a4.html, zine-letter.html (print to PDF at 100%)
const fs = require('fs'), path = require('path');
const Z = require('../zine_fold_core.js');
const out = process.argv[2];
const NAME = ['Cover', '1', '2', '3', '4', '5', '6', 'Back cover'];
for (const [id, W, H] of [['a4', 297, 210], ['letter', 279.4, 215.9]]) {
  const w = W / 4, h = H / 2, m = 6.5;
  let g = '';
  for (const c of Z.CELLS) {
    const p = Z.PAGES[c], x = (+c[1] - 1) * w, top = c[0] === 't';
    // The top row is printed upside down so it reads upright once folded.
    const tf = top ? `translate(${x + w} ${h}) rotate(180)` : `translate(${x} ${h})`;
    g += `<g data-cell="${c}" data-page="${p}" transform="${tf}"><text x="${w / 2}" y="${h - m - 1.5}" text-anchor="middle" font-size="3.6">${NAME[p]}</text></g>`;
  }
  const v = [1, 2, 3].map(i => `<line x1="${i * w}" y1="0" x2="${i * w}" y2="${H}"/>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}" font-family="Helvetica,Arial,sans-serif" fill="#555">
<g stroke="#bbb" stroke-width=".25" stroke-dasharray="2 1.6">${v}<line x1="0" y1="${h}" x2="${w}" y2="${h}"/><line x1="${3 * w}" y1="${h}" x2="${W}" y2="${h}"/></g>
<line data-cut x1="${w}" y1="${h}" x2="${3 * w}" y2="${h}" stroke="#c8102e" stroke-width=".5"/>
<text x="${2 * w + 2}" y="${h - 1.6}" font-size="3" fill="#c8102e">Cut only this line</text>${g}</svg>`;
  fs.writeFileSync(path.join(out, `zine-${id}.html`), `<!doctype html><meta charset="utf-8"><title>Eight-page zine sheet</title><style>@page{size:${W}mm ${H}mm;margin:0}html,body{margin:0}svg{display:block}</style>${svg}`);
}
