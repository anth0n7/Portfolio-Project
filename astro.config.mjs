import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://anthonythomas.dev',
  integrations: [react()],
  // Job Search Copilot's case study became part of Ardua's (its phase two).
  redirects: { '/projects/job-search-copilot': '/projects/ardua' },
  vite: { plugins: [tailwindcss()] },
});
