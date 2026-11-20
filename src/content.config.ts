import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const mira = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/mira' }),
  schema: z.object({
    title: z.string(),
    part: z.string(),
    order: z.number(),
    summary: z.string(),
    status: z.enum(['draft', 'ready', 'waits-on-phase20']),
    kind: z.enum(['result', 'concept', 'reference', 'overview']).default('concept'),
  }),
});

export const collections = { mira };
