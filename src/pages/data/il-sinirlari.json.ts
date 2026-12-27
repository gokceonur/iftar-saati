/** Province borders for "Konumumu kullan". Loaded only when someone uses it. */
import type { APIRoute } from 'astro';
import borderTowns from '../../data/border-towns.json';
import borders from '../../data/province-borders.json';
import type { ProvinceMap } from '../../lib/geo.ts';

const map: ProvinceMap = { borders, borderTowns };
export const GET: APIRoute = () => new Response(JSON.stringify(map));
