/** Province borders for "Konumumu kullan". Loaded only when someone uses it. */
import type { APIRoute } from 'astro';
import borders from '../../data/province-borders.json';

export const GET: APIRoute = () => new Response(JSON.stringify(borders));
