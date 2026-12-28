// Results for the draft at /mira/dev/. Nobody types them: src/data/numbers.yaml points into the MIRA repo.
//   npm run numbers                              follow every pointer at the locked commit, write the generated files
//   npm run numbers -- --bump <commit|latest>    show what would change at another commit (add --write to accept)
//   npm run numbers -- --check                   offline: fail if the generated files are stale or edited by hand
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { load } from 'js-yaml';

const POINTERS = 'src/data/numbers.yaml';
const OUT = 'src/data/numbers.generated.json';
const PAIRS = 'src/data/astral-pairs.json';
const CACHE = '.cache/mira';
const CONTENT = 'src/content/mira-dev';
const KINDS = ['predicted-held', 'predicted-failed', 'measured', 'counted-after', 'outside-lab'];

const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const die = (msgs) => { for (const m of [msgs].flat()) console.error(`numbers: ${m}`); process.exit(1); };
const git = (...a) => execFileSync('git', a, { cwd: CACHE, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 28 });

const num = (v) => { if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error(`expected a number, got ${JSON.stringify(v)}`); return v; };
const signed = (v) => (v < 0 ? '−' : '+') + Math.abs(v).toFixed(1);
const FILTERS = {
  int: (v) => { if (!Number.isInteger(num(v))) throw new Error(`${v} is not a whole number`); return v.toLocaleString('en-US'); },
  pct: (v) => `${Math.round(num(v) * 100)}%`,
  points: (v) => `${signed(num(v) * 100)} points`,
  points_ci: (v) => { if (!Array.isArray(v) || v.length !== 2) throw new Error('expected [low, high]'); return `[${v.map((x) => (num(x) * 100).toFixed(1).replace('-', '−')).join(', ')}]`; },
  dec3: (v) => num(v).toFixed(3),
  str: (v) => { if (typeof v !== 'string') throw new Error('expected text'); return v; },
};

function open(commit) {
  if (!/^[0-9a-f]{40}$/.test(commit)) throw new Error(`lock.commit must be a full 40-character commit, got "${commit}"`);
  try { git('cat-file', '-e', `${commit}^{commit}`); } catch { git('fetch', '-q', '--depth', '1', 'origin', commit); }
  const cache = new Map();
  return (file) => {
    if (!cache.has(file)) {
      try { cache.set(file, git('show', `${commit}:${file}`)); } catch { throw new Error(`${file} does not exist at ${commit.slice(0, 7)}`); }
    }
    return cache.get(file);
  };
}

function follow(root, where) {
  let o = root;
  for (const m of where.matchAll(/\[(\w+)=([^\]]+)\]|\[(\d+)\]|([^.[\]]+)/g)) {
    if (m[1]) {
      const hits = Array.isArray(o) ? o.filter((x) => String(x?.[m[1]]) === m[2]) : [];
      if (hits.length !== 1) throw new Error(`[${m[1]}=${m[2]}] matches ${hits.length} items, not 1`);
      o = hits[0];
    } else {
      const k = m[3] ?? m[4];
      if (o === null || typeof o !== 'object' || !Object.hasOwn(o, k)) throw new Error(`no "${k}" in ${where}`);
      o = o[k];
    }
  }
  return o;
}

function resolve(doc, commit) {
  const read = open(commit);
  const parsed = new Map();
  const json = (f) => { if (!parsed.has(f)) parsed.set(f, JSON.parse(read(f))); return parsed.get(f); };
  const errors = [];
  const numbers = {};
  for (const key of Object.keys(doc.numbers).sort()) {
    const e = doc.numbers[key];
    try {
      if (!e.means) throw new Error('needs a "means" sentence');
      if (!KINDS.includes(e.kind)) throw new Error(`unknown kind "${e.kind}"`);
      if (e.prereg) read(e.prereg);
      const sources = [e.at].flat().map((p) => { const [file, where] = p.split(' # ').map((s) => s.trim()); return { file, path: where }; });
      const raw = sources.map((s) => follow(json(s.file), s.path));
      const text = String(e.show).replace(/\{(\d+)\|(\w+)\}/g, (_, i, f) => {
        if (!FILTERS[f]) throw new Error(`unknown filter "${f}"`);
        if (!(i in raw)) throw new Error(`show uses {${i}} but there are ${raw.length} pointers`);
        return FILTERS[f](raw[i]);
      });
      if (/[{}]/.test(text)) throw new Error(`could not read show: "${e.show}"`);
      numbers[key] = { text, raw, means: e.means, kind: e.kind, ...(e.prereg && { prereg: e.prereg }), sources };
    } catch (err) { errors.push(`${key}: ${err.message}`); }
  }
  if (errors.length) die(errors);
  // The 35-dot figure, from the same commit.
  const seen = json('results/phase22/p22d.json').P_22D_1.per_target;
  const pairs = json('results/astral_validation_set.json').targets.map((t) => ({
    target: t.target, textbook: t.traditional, robot: t.predicted,
    textbookPurity: t.trad_best_purity, robotPurity: t.pred_best_purity, textbookT: t.trad_best_T, robotT: t.pred_best_T,
    written: seen[t.target].count, answers: seen[t.target].n_parsed,
  }));
  return { numbers, pairs: JSON.stringify(pairs, null, 1) + '\n' };
}

const seal = (body) => sha(JSON.stringify(body));
function write(src, commit, { numbers, pairs }) {
  const body = { note: 'Generated by scripts/numbers.mjs from numbers.yaml. Do not edit.', commit, pointers: sha(src), pairs: sha(pairs), numbers };
  fs.writeFileSync(PAIRS, pairs);
  fs.writeFileSync(OUT, JSON.stringify({ ...body, seal: seal(body) }, null, 1) + '\n');
}

const args = process.argv.slice(2);
let src = fs.readFileSync(POINTERS, 'utf8');
const doc = load(src);

if (args.includes('--check')) {
  if (!fs.existsSync(OUT)) die(`${OUT} is missing. Run "npm run numbers".`);
  const { seal: s, ...body } = JSON.parse(fs.readFileSync(OUT, 'utf8'));
  if (seal(body) !== s) die(`${OUT} was edited by hand. Run "npm run numbers".`);
  if (body.pointers !== sha(src)) die(`${POINTERS} changed since ${OUT} was made. Run "npm run numbers".`);
  if (body.pairs !== sha(fs.readFileSync(PAIRS, 'utf8'))) die(`${PAIRS} was edited by hand. Run "npm run numbers".`);
  console.log(`numbers: ${Object.keys(body.numbers).length} values, locked at ${body.commit.slice(0, 7)}`);
  process.exit(0);
}

try {
  if (!fs.existsSync(path.join(CACHE, 'HEAD'))) {
    fs.mkdirSync(CACHE, { recursive: true });
    git('init', '-q', '--bare');
    git('remote', 'add', 'origin', doc.lock.repo);
  }
  const at = args.indexOf('--bump');
  if (at < 0) {
    const r = resolve(doc, doc.lock.commit);
    write(src, doc.lock.commit, r);
    for (const [k, v] of Object.entries(r.numbers)) console.log(`${k.padEnd(26)}${v.text}`);
    console.log(`\nnumbers: wrote ${Object.keys(r.numbers).length} values at ${doc.lock.commit.slice(0, 7)}`);
  } else {
    let to = args[at + 1];
    if (!to || to.startsWith('--')) die('--bump needs a full commit, or "latest"');
    if (to === 'latest') to = git('ls-remote', 'origin', 'HEAD').split(/\s/)[0];
    const old = resolve(doc, doc.lock.commit);
    const neu = resolve(doc, to);
    const files = fs.readdirSync(CONTENT).filter((f) => f.endsWith('.md'));
    const moved = Object.keys(neu.numbers).filter((k) => old.numbers[k].text !== neu.numbers[k].text);
    console.log(`${doc.lock.commit.slice(0, 7)} -> ${to.slice(0, 7)}: ${moved.length} printed number(s) change${old.pairs === neu.pairs ? '' : '; the 35-dot figure changes'}`);
    for (const k of moved) {
      const used = files.filter((f) => fs.readFileSync(path.join(CONTENT, f), 'utf8').includes(`:f[${k}]`));
      console.log(`  ${k}: ${old.numbers[k].text} -> ${neu.numbers[k].text}   used in: ${used.join(', ') || 'nothing'}`);
    }
    if (args.includes('--write')) {
      src = src.replace(doc.lock.commit, to);
      fs.writeFileSync(POINTERS, src);
      write(src, to, neu);
      console.log('Written. Reread every sentence that uses a changed number before you commit.');
    } else console.log('Nothing written. Add --write to accept.');
  }
} catch (err) { die(err.stderr?.toString().trim() || err.message); }
