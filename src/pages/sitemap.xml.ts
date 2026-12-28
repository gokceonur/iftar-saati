import type { APIRoute } from 'astro';
import { cities } from '../data/cities.ts';

export const GET: APIRoute = ({ site }) => {
  const urls = ['/', ...cities.map((city) => `/${city.slug}`)].map((path) => `<url><loc>${new URL(path, site)}</loc></url>`);
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml' } },
  );
};
