// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://iftarsaati.gokceonur.com',
  trailingSlash: 'never',
  // GitHub Pages serves ankara.html for /ankara without a redirect.
  build: { format: 'file' },
  // iPhone 8 and X stop at iOS 16. Their Safari does not know light-dark(), so the build rewrites it.
  vite: { build: { cssTarget: ['ios16.4', 'safari16.4', 'chrome111', 'firefox114'] } },
  prefetch: { defaultStrategy: 'hover', prefetchAll: true },
});
