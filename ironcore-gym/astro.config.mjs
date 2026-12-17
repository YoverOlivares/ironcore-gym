import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://www.ironcoregym.pe',
  integrations: [sitemap()],
  prefetch: true,
});
