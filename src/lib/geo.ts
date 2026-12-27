/** Which province a point is in, and where a point is on the map. */

const toRad = (deg: number) => (deg * Math.PI) / 180;
/** The middle of Türkiye. Close enough to treat the country as flat. */
const SQUEEZE = Math.cos(toRad(39));

/** Borders of one province. Each ring is a flat list: longitude, latitude, longitude, latitude… */
export interface ProvinceBorder {
  plate: number;
  rings: number[][];
}

/** A town that the simplified borders put into a neighbouring province. */
export interface BorderTown {
  name: string;
  plate: number;
  lat: number;
  lng: number;
}

export interface ProvinceMap {
  borders: ProvinceBorder[];
  borderTowns: BorderTown[];
}

const KM_PER_DEGREE = 111;
/** Measured against OpenStreetMap: at 4 km the towns are right, and few places around them turn wrong. */
const BORDER_TOWN_KM = 4;
/** Harbours, small islands and beaches can lie just outside the simplified coast line. */
const MAX_KM_FROM_BORDER = 15;

/** Whether the point is inside the rings, and its distance to the nearest border in km. */
function locate(rings: number[][], lat: number, lng: number): { inside: boolean; km: number } {
  let inside = false;
  let km = Infinity;
  for (const ring of rings) {
    for (let i = 2; i < ring.length; i += 2) {
      // Both ends of the edge, in km from the point.
      const ax = (ring[i - 2] - lng) * SQUEEZE * KM_PER_DEGREE;
      const ay = (ring[i - 1] - lat) * KM_PER_DEGREE;
      const dx = (ring[i] - lng) * SQUEEZE * KM_PER_DEGREE - ax;
      const dy = (ring[i + 1] - lat) * KM_PER_DEGREE - ay;
      const crossesLatitude = ay > 0 !== ay + dy > 0;
      if (crossesLatitude && ax - (ay / dy) * dx > 0) inside = !inside;
      const nearest = Math.min(1, Math.max(0, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
      km = Math.min(km, Math.hypot(ax + nearest * dx, ay + nearest * dy));
    }
  }
  return { inside, km };
}

/** The plate code of the province at a point, or undefined outside Türkiye. */
export function provinceAt({ borders, borderTowns }: ProvinceMap, lat: number, lng: number): number | undefined {
  const kmTo = (town: BorderTown) => KM_PER_DEGREE * Math.hypot((town.lng - lng) * SQUEEZE, town.lat - lat);
  const town = [...borderTowns].sort((a, b) => kmTo(a) - kmTo(b))[0];
  if (town && kmTo(town) <= BORDER_TOWN_KM) return town.plate;

  const places = borders.map(({ plate, rings }) => ({ plate, ...locate(rings, lat, lng) }));
  const containing = places.find((place) => place.inside);
  if (containing) return containing.plate;
  const nearest = places.reduce((best, place) => (place.km < best.km ? place : best));
  return nearest.km <= MAX_KM_FROM_BORDER ? nearest.plate : undefined;
}

/** The projection of src/data/provinces.json: longitude and latitude in a box 1000 units wide. */
export const MAP_WIDTH = 1000;
export const MAP_HEIGHT = 425;
const WEST = 25.64;
const EAST = 44.83;
const NORTH = 42.12;
const SCALE = MAP_WIDTH / ((EAST - WEST) * SQUEEZE);

export function toMapPoint(lat: number, lng: number): { x: number; y: number } {
  return { x: (lng - WEST) * SQUEEZE * SCALE, y: (NORTH - lat) * SCALE };
}
