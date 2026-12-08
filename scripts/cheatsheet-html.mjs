// Converts docs/CHEATSHEET.md into a self-contained HTML page with copy buttons.
import { readFileSync, writeFileSync } from 'node:fs';
const [, , inPath, outPath] = process.argv;
const md = readFileSync(inPath, 'utf8').replace(/\r\n/g, '\n');

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = s => esc(s)
  .replace(/`([^`]+)`/g, (_, c) => `<code class="cp" title="Click to copy">${c}</code>`)
  .replace(/\[([^\]]+)\]\((#[\w-]+)\)/g, '<a href="$2">$1</a>') // [§1](#1-the-big-picture) -> link
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  .replace(/\*([^*]+)\*/g, '<em>$1</em>');
// Heading id, same rule as GitHub: "15. Flight alerts (Phase 6)" -> "15-flight-alerts-phase-6".
// So [§15](#15-flight-alerts-phase-6) works in this HTML page and on GitHub.
const slug = s => s.toLowerCase().replace(/[^\w\- ]/g, '').replace(/ /g, '-');
const INDEX = '0-interview-quick-index-start-here';

const lines = md.split('\n');
let html = '', i = 0;
while (i < lines.length) {
  const l = lines[i];
  if (l.startsWith('```')) {
    const buf = []; i++;
    while (i < lines.length && !lines[i].startsWith('```')) buf.push(lines[i++]);
    i++;
    html += `<div class="block"><button class="btn">Copy</button><pre>${esc(buf.join('\n'))}</pre></div>\n`;
    continue;
  }
  if (l.startsWith('|')) {
    const rows = [];
    while (i < lines.length && lines[i].startsWith('|')) rows.push(lines[i++]);
    const cells = r => r.slice(1, -1).split('|').map(c => c.trim());
    html += '<table><thead><tr>' + cells(rows[0]).map(c => `<th>${inline(c)}</th>`).join('') + '</tr></thead><tbody>';
    for (const r of rows.slice(2)) html += '<tr>' + cells(r).map(c => `<td>${inline(c)}</td>`).join('') + '</tr>';
    html += '</tbody></table>\n';
    continue;
  }
  if (l.startsWith('- ')) {
    html += '<ul>';
    while (i < lines.length && lines[i].startsWith('- ')) html += `<li>${inline(lines[i++].slice(2))}</li>`;
    html += '</ul>\n';
    continue;
  }
  const h = l.match(/^(#{1,3}) (.*)/);
  if (h) {
    const id = slug(h[2]);
    const back = h[1].length === 2 && id !== INDEX ? ` <a class="top" href="#${INDEX}">↑ index</a>` : '';
    html += `<h${h[1].length} id="${id}">${inline(h[2])}${back}</h${h[1].length}>\n`;
  }
  else if (l === '---') html += '<hr>\n';
  else if (l.trim()) html += `<p>${inline(l)}</p>\n`;
  i++;
}

const page = `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>FlightRewards Lab — Cheat Sheet</title>
<style>
  body { font: 16px/1.5 system-ui, sans-serif; max-width: 960px; margin: 2rem auto; padding: 0 1rem; color: #1d1d1f; }
  h1 { margin-bottom: .25rem; } h2 { margin-top: 2rem; border-bottom: 2px solid #ddd; padding-bottom: .25rem; }
  table { border-collapse: collapse; width: 100%; margin: .75rem 0; }
  th, td { border: 1px solid #ddd; padding: .4rem .6rem; text-align: left; vertical-align: top; }
  th { background: #f4f4f6; }
  code { font: 14px Consolas, monospace; background: #eef1f5; padding: 1px 5px; border-radius: 4px; cursor: pointer; }
  code:hover { background: #dce6f5; }
  code.copied { background: #c8f0d0; }
  .block { position: relative; }
  pre { background: #1e1e24; color: #f2f2f2; padding: .8rem 1rem; border-radius: 6px; overflow-x: auto; font: 14px Consolas, monospace; }
  .btn { position: absolute; top: .4rem; right: .4rem; font: 12px system-ui; padding: 2px 8px; cursor: pointer; }
  .tip { background: #fff8dc; border: 1px solid #eedc82; padding: .5rem .8rem; border-radius: 6px; }
  a.top { font-size: 13px; font-weight: normal; margin-left: .5rem; }
  hr { border: 0; border-top: 1px solid #eee; margin: 1.5rem 0; }
  @media print { code { cursor: auto; } .btn, .tip { display: none; } }
</style></head><body>
<p class="tip">Tip: click any <code>grey code</code> to copy it. Dark blocks have a Copy button.</p>
${html}
<script>
  const copy = (text, el) => navigator.clipboard.writeText(text).then(() => {
    el.classList.add('copied'); const old = el.textContent;
    if (el.tagName === 'BUTTON') el.textContent = 'Copied';
    setTimeout(() => { el.classList.remove('copied'); if (el.tagName === 'BUTTON') el.textContent = old; }, 900);
  });
  document.querySelectorAll('code.cp').forEach(c => c.addEventListener('click', () => copy(c.textContent, c)));
  document.querySelectorAll('.btn').forEach(b => b.addEventListener('click', () => copy(b.nextElementSibling.textContent, b)));
</script>
</body></html>
`;
writeFileSync(outPath, page);
console.log('wrote', outPath);
