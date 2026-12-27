// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://iftarsaati.gokceonur.com',
  trailingSlash: 'never',
  // GitHub Pages serves ankara.html for /ankara without a redirect.
  build: { format: 'file' },
  prefetch: { defaultStrategy: 'hover', prefetchAll: true },
});
