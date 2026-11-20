// Loads the two data files every page shares: findings (numbers) and references.
import fs from 'node:fs';
import path from 'node:path';
import { load as yamlLoad } from 'js-yaml';

const root = path.resolve(process.cwd(), 'src/data');

let findingsCache = null;
export function findings() {
  if (!findingsCache) findingsCache = yamlLoad(fs.readFileSync(path.join(root, 'findings.yaml'), 'utf8'));
  return findingsCache;
}

// ":f[27.validator]" -> { text, entry }
export function lookupFinding(key) {
  const [id, ...rest] = key.trim().split('.');
  const entry = findings()[id];
  const field = rest.join('.');
  if (!entry || !entry.values || !(field in entry.values)) return null;
  return { text: String(entry.values[field]), entry, id };
}

let refsCache = null;
export function refs() {
  if (refsCache) return refsCache;
  const src = fs.readFileSync(path.join(root, 'refs.bib'), 'utf8');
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
  refsCache = out;
  return out;
}
