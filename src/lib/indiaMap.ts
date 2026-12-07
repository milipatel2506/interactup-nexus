// India state boundaries (simplified from the udit-001/india-maps-data topojson, official outline) and a flat projection.
// Callers: src/components/Atlas.tsx. Data: src/data/india-states.json, rings of [lon, lat], first ring of a polygon is the outline.
import states from "@/data/india-states.json";

export interface StateShape { n: string; p: [number, number][][][] }
export const STATES = states as unknown as StateShape[];

const LON0 = 82.5;
const LAT0 = 22.5;
const K = Math.cos((23 * Math.PI) / 180);
const S = 0.115;

/** Equirectangular projection centred on India, in scene units (about 3.1 wide, 3.5 tall). */
export const project = (lon: number, lat: number): [number, number] => [(lon - LON0) * K * S, (lat - LAT0) * S];

/** Ray-casting point-in-ring on (lon, lat). */
export function inRing(lon: number, lat: number, ring: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Name of the state or territory containing a point, or null. */
export function stateAt(lat: number, lon: number): string | null {
  for (const s of STATES) for (const poly of s.p) if (inRing(lon, lat, poly[0])) return s.n;
  return null;
}
