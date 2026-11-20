import { defineConfig } from 'astro/config';
import remarkDirective from 'remark-directive';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import remarkLayers from './src/lib/remark-layers.mjs';
import { katexMacros } from './src/lib/katex-macros.mjs';

export default defineConfig({
  site: 'https://gowthamsundar.com',
  trailingSlash: 'always',
  markdown: {
    remarkPlugins: [remarkDirective, remarkMath, remarkLayers],
    rehypePlugins: [[rehypeKatex, { macros: { ...katexMacros }, strict: 'ignore' }]],
  },
  vite: { build: { chunkSizeWarningLimit: 2000 } },
});
