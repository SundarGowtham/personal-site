// Turns the authoring directives into HTML:
//   :::eli5 ... :::                      -> <section class="layer ..." id="<idea>--eli5">
//   ::fig{name="x" caption="..."}        -> <figure class="fig" data-fig="x">
//   :f[27.validator]                     -> a number from src/data/findings.yaml (the draft: numbers.yaml)
//   :cite[amari2016]                     -> a link to the reference list. The draft prints [1], [2, 3] in order of first use
//   ::bibliography                       -> the reference list (the draft: numbered, and only what it cites)
// An "idea" starts at every h2. "## Title {#my-id}" sets its id; otherwise the id is made from the title.
import fs from 'node:fs';
import { visit, SKIP } from 'unist-util-visit';
import { LAYERS } from './layers.mjs';
import { lookupFinding, refs } from './data.mjs';

const slug = (s) =>
  s.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').replace(/-+/g, '-');

const text = (node) => {
  let out = '';
  visit(node, (n) => {
    if (n.type === 'text' || n.type === 'inlineCode' || n.type === 'inlineMath') out += n.value;
  });
  return out;
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function layerProps(name, id) {
  const def = LAYERS[name];
  return {
    id,
    className: ['layer', `l-${name}`, `fam-${def.family}`, ...def.modes.map((m) => `m-${m}`)],
    'data-layer': name,
    'data-label': def.label,
  };
}

// The draft numbers its references in the order the text first cites them and lists only those.
const DEV_DIR = 'src/content/mira-dev';
const citedInDev = () => {
  const order = (t) => Number(t.match(/^order:\s*([\d.]+)/m)?.[1] ?? Infinity);
  const files = fs.readdirSync(DEV_DIR).filter((f) => f.endsWith('.md')).map((f) => fs.readFileSync(`${DEV_DIR}/${f}`, 'utf8')).sort((x, y) => order(x) - order(y));
  return [...new Set(files.flatMap((t) => [...t.matchAll(/:cite\[([^\]]+)\]/g)].flatMap((m) => m[1].split(',').map((k) => k.trim()))))];
};

// "Chen, Jiadong and Cross, Samuel R. and others" -> "J. Chen, S. R. Cross, et al."
const authorList = (a = '') => {
  const names = a.split(/\s+and\s+/).map((n) => {
    if (n === 'others') return 'et al.';
    if (/^\{.*\}$/.test(n) || !n.includes(',')) return n.replace(/[{}]/g, '');
    const [last, first] = n.split(/,\s*/);
    return `${first.split(/\s+/).map((w) => w.split('-').map((x) => `${x[0]}.`).join('-')).join(' ')} ${last}`;
  });
  return names.length === 2 && names[1] !== 'et al.' ? names.join(' and ') : names.join(', ');
};

function numberedBibliography() {
  const all = refs(true);
  const items = citedInDev().filter((k) => all[k]).map((k) => {
    const r = all[k];
    const href = r.url || (r.eprint && `https://arxiv.org/abs/${r.eprint}`);
    const label = r.url?.startsWith('https://doi.org/') ? `doi:${r.url.slice(16)}` : r.eprint && !r.url ? `arXiv:${r.eprint}` : r.url?.replace(/^https?:\/\/([^/]+).*$/, '$1');
    const where = [r.journal || r.booktitle || r.publisher || r.howpublished, [r.volume, r.pages].filter(Boolean).join(', ')].filter(Boolean).join(' ');
    const tail = [authorList(r.author), `<i>${esc(r.title || '')}</i>`, esc([where, r.year && `(${r.year})`].filter(Boolean).join(' '))];
    return `<li id="ref-${esc(k)}">${esc(tail[0]).replace(/\.$/, '')}. ${tail[1]}. ${tail[2]}.${href ? ` <a href="${esc(href)}">${esc(label)}</a>` : ''}</li>`;
  });
  return `<ol class="bibliography numbered">${items.join('\n')}</ol>`;
}

function bibliographyHtml(dev) {
  if (dev) return numberedBibliography();
  const all = Object.values(refs()).sort((a, b) => a.short.localeCompare(b.short));
  const items = all.map((r) => {
    const where = [r.journal || r.booktitle || r.publisher || r.howpublished, r.volume, r.year].filter(Boolean).join(', ');
    const link = r.url ? ` <a href="${esc(r.url)}">link</a>` : r.eprint ? ` <a href="https://arxiv.org/abs/${esc(r.eprint)}">arXiv:${esc(r.eprint)}</a>` : '';
    return `<li id="ref-${esc(r.key)}"><span class="ref-key">${esc(r.short)}</span> ${esc(r.author || '')}. <i>${esc(r.title || '')}</i>. ${esc(where)}.${link}</li>`;
  });
  return `<ol class="bibliography">${items.join('\n')}</ol>`;
}

// Every MIRA page is rendered into one long article at /mira/. Inside it, a page's ideas become h3s with
// ids prefixed by the page name ("tilt-natural"), and links to the old per-page URLs become in-page anchors.
const pageOf = (file) => {
  const m = String(file.path || file.history?.[0] || '').match(/content\/mira(?:-dev)?\/(?:.*\/)?([^/]+)\.md$/);
  return m ? (m[1] === 'index' ? 'overview' : m[1]) : null;
};
export const rewriteHref = (url) => {
  const m = url.match(/^\/mira\/(?:[\w-]+\/)?([\w-]+)\/(?:#([\w-]+))?$/);
  if (m) return m[2] ? `#${m[1]}-${m[2]}` : `#${m[1]}`;
  if (url === '/mira/') return '#overview';
  return url;
};

export default function remarkLayers() {
  return (tree, file) => {
    const page = pageOf(file);
    const dev = /content\/mira-dev\//.test(String(file.path || file.history?.[0] || ''));
    let idea = page || 'top';
    const seen = new Map();
    const nextId = (name) => {
      const base = `${idea}--${name}`;
      const n = (seen.get(base) || 0) + 1;
      seen.set(base, n);
      return n === 1 ? base : `${base}-${n}`;
    };
    const fail = (msg, node) => file.fail(msg, node);

    visit(tree, (node, index, parent) => {
      // Notes to the linter stay out of the page.
      if (node.type === 'html' && /^<!--\s*n-ok:/.test(node.value)) { node.value = ''; return; }
      if (node.type === 'heading' && node.depth === 2) {
        let title = text(node);
        const m = title.match(/\s*\{#([\w-]+)\}\s*$/);
        if (m) {
          idea = m[1];
          const last = node.children[node.children.length - 1];
          if (last && last.type === 'text') last.value = last.value.replace(/\s*\{#[\w-]+\}\s*$/, '');
        } else idea = slug(title);
        if (page) { idea = `${page}-${idea}`; node.depth = 3; }
        node.data = { ...(node.data || {}), hProperties: { id: idea, className: ['idea'] } };
        return;
      }
      if (page && !dev && node.type === 'link' && node.url.startsWith('/mira/')) {
        node.url = rewriteHref(node.url);
      }

      if (node.type === 'containerDirective') {
        if (!LAYERS[node.name]) fail(`Unknown layer ":::${node.name}"`, node);
        const props = layerProps(node.name, nextId(node.name));
        node.data = { hName: 'section', hProperties: props };
        node.children.unshift({
          type: 'paragraph',
          data: { hName: 'div', hProperties: { className: ['layer-tag'], 'aria-hidden': 'true' } },
          children: [{ type: 'text', value: LAYERS[node.name].label }],
        });
        return;
      }

      if (node.type === 'leafDirective') {
        if (node.name === 'fig') {
          const a = node.attributes || {};
          if (!a.name) fail('::fig needs a name', node);
          const cls = ['fig'];
          const props = { 'data-fig': a.name };
          if (a.layer) {
            if (!LAYERS[a.layer]) fail(`Unknown layer "${a.layer}" on ::fig`, node);
            Object.assign(props, layerProps(a.layer, nextId(a.layer)));
            cls.push(...props.className);
          }
          props.className = cls;
          if (a.wide !== undefined) props.className.push('wide');
          const cap = a.caption || '';
          parent.children[index] = {
            type: 'html',
            value:
              `<figure ${Object.entries(props).map(([k, v]) => `${k === 'className' ? 'class' : k}="${esc(Array.isArray(v) ? v.join(' ') : v)}"`).join(' ')}>` +
              `<div class="fig-stage" role="img" aria-label="${esc(a.alt || cap)}"><noscript>This figure is interactive and needs JavaScript. ${esc(cap)}</noscript></div>` +
              (cap ? `<figcaption>${esc(cap)}</figcaption>` : '') +
              `</figure>`,
          };
          return SKIP;
        }
        if (node.name === 'bibliography') {
          parent.children[index] = { type: 'html', value: bibliographyHtml(dev) };
          return SKIP;
        }
        fail(`Unknown directive "::${node.name}"`, node);
      }

      if (node.type === 'textDirective') {
        const label = text(node);
        if (node.name === 'f') {
          const hit = lookupFinding(label, dev);
          if (!hit) fail(`No finding value "${label}" in src/data/${dev ? 'numbers.yaml' : 'findings.yaml'}`, node);
          parent.children[index] = {
            type: 'html',
            value: `<span class="num" data-f="${esc(label)}" data-status="${esc(hit.entry.status)}" title="${esc(hit.entry.source || '')}">${esc(hit.text)}</span>`,
          };
          return SKIP;
        }
        if (node.name === 'cite') {
          const keys = label.split(',').map((k) => k.trim());
          const order = dev ? citedInDev() : null;
          const parts = keys.map((k) => {
            const r = refs(dev)[k];
            if (!r) fail(`No reference "${k}" in src/data/${dev ? 'refs-dev.bib' : 'refs.bib'}`, node);
            if (dev) return `<a href="#ref-${esc(k)}" title="${esc(`${r.short}. ${r.title || ''}`)}">${order.indexOf(k) + 1}</a>`;
            return `<a class="cite" href="${page ? '' : '/mira/'}#ref-${esc(k)}">${esc(r.short)}</a>`;
          });
          parent.children[index] = { type: 'html', value: dev ? `<sup class="cite-n">[${parts.join(', ')}]</sup>` : `(${parts.join('; ')})` };
          return SKIP;
        }
        // Anything else that merely looks like a directive (for example "3:1") goes back to plain text.
        parent.children[index] = { type: 'text', value: `:${node.name}${label ? `[${label}]` : ''}` };
        return SKIP;
      }
    });
  };
}
