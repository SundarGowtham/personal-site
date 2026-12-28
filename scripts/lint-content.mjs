// npm run lint:content
// Checks every page in src/content/mira: layer names exist, the layers Paper mode needs are present,
// banned words and British spellings are absent, pending layers carry no final numbers, and every
// :f[...], :cite[...] and ::fig{name=...} points at something that exists.
// Errors exit 1. Missing Learner layers are warnings, listed per page.
import fs from 'node:fs';
import path from 'node:path';
import { LAYERS, REQUIRED, LEARNER_CHAIN } from '../src/lib/layers.mjs';
import { lookupFinding, refs } from '../src/lib/data.mjs';

const ROOTS = ['src/content/mira', 'src/content/mira-dev'].map((d) => path.resolve(d));
const registry = fs.readFileSync('src/figures/registry.ts', 'utf8');
const FIGS = new Set([...registry.matchAll(/^\s*'([\w-]+)':/gm)].map((m) => m[1]));

const BANNED = [
  [/\bpractic(e|es|ed|ing)\b/i, 'say "RL", never "practice"'],
  [/\bimitation\b/i, 'say "SFT", never "imitation"'],
  [/\bfields?\b/i, 'no "field": say "exponential tilt" or "reward"'],
  [/\b(RL|reinforcement learning)\s+(vs\.?|versus)\s+fine-tuning\b/i, 'RL and SFT are both fine-tuning'],
  [/\bfine-tuning\s+(vs\.?|versus)\s+(RL|reinforcement learning)\b/i, 'RL and SFT are both fine-tuning'],
];
const BRITISH = /\b(colour\w*|behaviour\w*|favour\w*|honour\w*|labour\w*|neighbour\w*|analys(e|ed|ing)|optimis\w*|organis\w*|recognis\w*|realis(e|ed|es|ing|ation)|normalis\w*|summaris\w*|characteris\w*|minimis\w*|maximis\w*|randomis\w*|generalis\w*|parametris\w*|tokenis\w*|visualis\w*|binaris\w*|centre|centres|metre|metres|labelled|labelling|modelling|modelled|travelling|cancelled|grey|programme|catalogue|defence|licence|artefact\w*|judgement|whilst|amongst|practise)\b/i;

const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.md') ? [path.join(d, e.name)] : []));

let errors = 0;
let warnings = 0;
for (const file of ROOTS.flatMap(walk).sort()) {
  const rel = path.relative(process.cwd(), file);
  const dev = rel.split(path.sep).includes('mira-dev');
  const src = fs.readFileSync(file, 'utf8');
  const fm = (src.match(/^---\n([\s\S]*?)\n---/) || [, ''])[1];
  const kind = (fm.match(/^kind:\s*(\S+)/m) || [, 'concept'])[1];
  const body = src.slice(fm.length + 8);
  const err = (msg) => { errors++; console.log(`  error  ${rel}: ${msg}`); };
  const warn = (msg) => { warnings++; console.log(`  warn   ${rel}: ${msg}`); };

  // layers, with their content, via a colon-count stack
  const lines = body.split('\n');
  const present = new Set();
  const stack = [];
  const pendingBlocks = [];
  let inFence = false;
  lines.forEach((line, i) => {
    if (/^```/.test(line)) inFence = !inFence;
    if (inFence) return;
    const open = line.match(/^(:{3,})([a-z0-9-]+)/i);
    const close = line.match(/^(:{3,})\s*$/);
    const fig = line.match(/^::fig\{(.*)\}/);
    if (open) {
      if (!LAYERS[open[2]]) err(`line ${i + 1}: unknown layer ":::${open[2]}"`);
      present.add(open[2]);
      stack.push({ name: open[2], colons: open[1].length, text: [] });
    } else if (close) {
      while (stack.length) {
        const top = stack.pop();
        if (top.name === 'pending') pendingBlocks.push(top.text.join('\n'));
        if (top.colons === close[1].length) break;
      }
    } else if (fig) {
      const name = (fig[1].match(/name="([^"]+)"/) || [])[1];
      const layer = (fig[1].match(/layer="([^"]+)"/) || [])[1];
      if (!name || !FIGS.has(name)) err(`line ${i + 1}: figure "${name}" is not in src/figures/registry.ts`);
      if (layer) { if (!LAYERS[layer]) err(`line ${i + 1}: unknown layer "${layer}" on ::fig`); present.add(layer); }
    } else stack.forEach((s) => s.text.push(line));
  });
  if (stack.length) err(`unclosed layer ":::${stack[stack.length - 1].name}"`);

  for (const alts of REQUIRED[kind] || []) if (!alts.some((a) => present.has(a))) err(`kind "${kind}" needs a ${alts.map((a) => `:::${a}`).join(' or ')} layer (Paper mode)`);
  const missing = (LEARNER_CHAIN[kind] || []).filter((l) => !present.has(l));
  if (missing.length) warn(`Learner chain incomplete, missing: ${missing.join(', ')}`);

  for (const p of pendingBlocks) {
    if (/:f\[/.test(p)) err('a pending layer cites a final number (:f[...]); pending results carry no numbers');
    if (!/(Phase 20|P-20-\d|registered)/.test(p)) err('a pending layer must say what is registered and where (mention Phase 20, P-20-n or "registered")');
  }

  const prose = body.replace(/```[\s\S]*?```/g, '').replace(/`[^`]*`/g, '').replace(/\]\([^)]*\)/g, ']');
  const text = fm.replace(/^(title|summary):/gm, '') + '\n' + prose;
  for (const [re, why] of BANNED) { const m = text.match(re); if (m) err(`banned wording "${m[0]}": ${why}`); }
  const brit = text.match(BRITISH);
  if (brit) err(`British spelling "${brit[0]}"`);

  for (const m of body.matchAll(/:f\[([^\]]+)\]/g)) if (!lookupFinding(m[1], dev)) err(`:f[${m[1]}] is not in src/data/${dev ? 'numbers.yaml (then run "npm run numbers")' : 'findings.yaml'}`);
  // The draft: results come from pointers. Other people's numbers are fine: put <!-- n-ok: reason --> on the same line.
  if (dev) lines.forEach((line, i) => {
    if (/<!--\s*n-ok:/.test(line)) return;
    const bare = line.replace(/:f\[[^\]]*\]/g, '').replace(/`[^`]*`/g, '').replace(/\$[^$]*\$/g, '').replace(/\]\([^)]*\)/g, ']').replace(/:cite\[[^\]]*\]/g, '');
    const m = bare.match(/\d[\d,.]*\s?%|[+−-]?\d+(\.\d+)? points|\b\d+\.\d+\b|\b\d+ of (the )?\d+\b|\b\d+\/\d+\b/);
    if (m) warn(`line ${i + 1}: "${m[0]}" is typed by hand; point to it from numbers.yaml, or mark the line <!-- n-ok: reason -->`);
  });
  for (const m of body.matchAll(/:cite\[([^\]]+)\]/g)) for (const k of m[1].split(',')) if (!refs(dev)[k.trim()]) err(`:cite[${k.trim()}] is not in src/data/refs.bib`);
}

console.log(`\nlint:content: ${errors} error(s), ${warnings} warning(s)`);
process.exit(errors ? 1 : 0);
