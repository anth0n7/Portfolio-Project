import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { trackNames } from './data/music';

// One Markdown file per Project. The body is the Case Study; the frontmatter feeds the home-page row.
const projects = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/projects' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      kind: z.string(),
      // The project's cassette in the room: which label design it uses (see art/room/tapes.py), and the music it
      // plays (one of the tracks in src/data/music.ts).
      label: z.enum(['midnight', 'sunset', 'clouds']).default('clouds'),
      track: z.enum(trackNames).optional(),
      // Shown first in the room's panel: two or three short points a recruiter should see.
      highlights: z.array(z.string()).default([]),
      // True while the screenshots are out of date: the room marks them as placeholders.
      oldScreenshots: z.boolean().default(false),
      order: z.number(),
      summary: z.string(),
      tech: z.array(z.string()),
      links: z.array(z.object({ label: z.string(), href: z.url() })),
      cover: image().optional(),
      coverAlt: z.string().optional(),
      gallery: z.array(z.object({ src: image(), alt: z.string(), caption: z.string() })).default([]),
    }),
});

export const collections = { projects };
