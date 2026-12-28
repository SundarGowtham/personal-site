// Loads the two data files every page shares: findings (numbers) and references.
import fs from 'node:fs';
import path from 'node:path';
import { load as yamlLoad } from 'js-yaml';

const root = path.resolve(process.cwd(), 'src/data');

// The draft at /mira/dev/ also reads findings-dev.yaml and refs-dev.bib. The live paper never does.
const findingsCache = {};
export function findings(dev = false) {
  if (!findingsCache[dev]) {
    const read = (f) => yamlLoad(fs.readFileSync(path.join(root, f), 'utf8'));
    findingsCache[dev] = dev ? { ...read('findings.yaml'), ...read('findings-dev.yaml') } : read('findings.yaml');
  }
  return findingsCache[dev];
}

// ":f[27.validator]" -> { text, entry }
export function lookupFinding(key, dev = false) {
  const [id, ...rest] = key.trim().split('.');
  const entry = findings(dev)[id];
  const field = rest.join('.');
  if (!entry || !entry.values || !(field in entry.values)) return null;
  return { text: String(entry.values[field]), entry, id };
}

const refsCache = {};
export function refs(dev = false) {
  if (refsCache[dev]) return refsCache[dev];
  const src = (dev ? ['refs.bib', 'refs-dev.bib'] : ['refs.bib']).map((f) => fs.readFileSync(path.join(root, f), 'utf8')).join('\n');
  const out = {};
  const re = /@(\w+)\s*\{\s*([^,\s]+)\s*,([\s\S]*?)\n\}/g;
  let m;
  while ((m = re.exec(src))) {
    const fields = {};
    const fr = /(\w+)\s*=\s*\{([\s\S]*?)\}\s*,?\s*(?=\n\s*\w+\s*=|\s*$)/g;
    let f;
    while ((f = fr.exec(m[3]))) fields[f[1].toLowerCase()] = f[2].replace(/\s+/g, ' ').trim();
    const first = (fields.author || '').split(' and ')[0];
    const last = first.includes(',') ? first.split(',')[0] : first.split(' ').slice(-1)[0];
    const many = (fields.author || '').includes(' and ');
    out[m[2]] = { key: m[2], type: m[1], ...fields, short: `${last}${many ? ' et al.' : ''} ${fields.year || ''}`.trim() };
  }
  refsCache[dev] = out;
  return out;
}
