import type { City } from './types.ts';

const EARTH_RADIUS_KM = 6371;
const toRad = (deg: number) => (deg * Math.PI) / 180;

export function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return EARTH_RADIUS_KM * 2 * Math.asin(Math.sqrt(a));
}

/** The provincial centre closest to a point, and how far away it is. */
export function nearestCity(cities: City[], lat: number, lng: number): { city: City; km: number } {
  return cities
    .map((city) => ({ city, km: distanceKm(lat, lng, city.lat, city.lng) }))
    .reduce((best, candidate) => (candidate.km < best.km ? candidate : best));
}

/**
 * The projection of the province map (src/data/provinces.json): longitude and latitude
 * scaled for 39° north, in a box 1000 units wide.
 */
export const MAP_WIDTH = 1000;
export const MAP_HEIGHT = 425;
const WEST = 25.64;
const EAST = 44.83;
const NORTH = 42.12;
const SQUEEZE = Math.cos(toRad(39));
const SCALE = MAP_WIDTH / ((EAST - WEST) * SQUEEZE);

export function toMapPoint(lat: number, lng: number): { x: number; y: number } {
  return { x: (lng - WEST) * SQUEEZE * SCALE, y: (NORTH - lat) * SCALE };
}
