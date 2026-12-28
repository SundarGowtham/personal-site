import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const article = (base: string) => defineCollection({
  loader: glob({ pattern: '**/*.md', base }),
  schema: z.object({
    title: z.string(),
    part: z.string(),
    order: z.number(),
    summary: z.string(),
    status: z.enum(['draft', 'ready', 'waits-on-phase20']),
    kind: z.enum(['result', 'concept', 'reference', 'overview']).default('concept'),
  }),
});

// mira = the live paper at /mira/. miraDev = the draft in progress at /mira/dev/.
export const collections = { mira: article('./src/content/mira'), miraDev: article('./src/content/mira-dev') };
