// Runs after astro build. Astro logs a Markdown error but still succeeds, leaving the section empty. This fails instead.
import fs from 'node:fs';
import path from 'node:path';

const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.md') ? [path.join(d, e.name)] : []));
let bad = 0;
for (const [dir, page] of [['src/content/mira', 'dist/mira/index.html'], ['src/content/mira-dev', 'dist/mira/dev/index.html']]) {
  const html = fs.readFileSync(page, 'utf8');
  for (const file of walk(dir)) {
    const body = fs.readFileSync(file, 'utf8').replace(/^---\n[\s\S]*?\n---/, '').trim();
    if (!body) continue;
    const name = path.basename(file, '.md');
    const id = name === 'index' ? 'overview' : name;
    const start = html.search(new RegExp(`<section[^>]*\\bid="${id}"`));
    const prose = start < 0 ? -1 : html.indexOf('<div class="prose"', start);
    const inside = prose < 0 ? '' : html.slice(html.indexOf('>', prose) + 1).trimStart();
    if (!inside || inside.startsWith('</div>')) { bad++; console.error(`check-built: "${id}" is empty on ${page}, but ${file} has text`); }
  }
}

// Every number on the draft page must be the one in numbers.generated.json (Astro can reuse old text from its cache).
const { numbers } = JSON.parse(fs.readFileSync('src/data/numbers.generated.json', 'utf8'));
const unesc = (t) => t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
let shown = 0;
for (const m of fs.readFileSync('dist/mira/dev/index.html', 'utf8').matchAll(/<span class="num" data-f="([^"]+)"[^>]*>([^<]*)<\/span>/g)) {
  shown++;
  const want = numbers[unesc(m[1])]?.text;
  if (unesc(m[2]) !== want) { bad++; console.error(`check-built: ${m[1]} prints "${unesc(m[2])}" but should be "${want}"`); }
}
if (bad) process.exit(1);
console.log(`check-built: every section has its text, and all ${shown} printed numbers match`);
