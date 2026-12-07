// Geography helpers for the Living Atlas. Coordinates are approximate and used only for visualisation.
// Callers: src/components/Atlas.tsx, src/app/atlas/page.tsx.

/** [lat, lon] for chapter cities and the extra cities colleges can choose when planting a flag. */
export const CITY: Record<string, [number, number]> = {
  "New Delhi": [28.61, 77.21], Mumbai: [19.07, 72.88], Bengaluru: [12.97, 77.59], Pune: [18.52, 73.86],
  Hyderabad: [17.38, 78.48], Jaipur: [26.91, 75.79], Kolkata: [22.57, 88.36], Lucknow: [26.85, 80.95],
  Chennai: [13.08, 80.27], Indore: [22.72, 75.86],
  Ahmedabad: [23.02, 72.57], Chandigarh: [30.73, 76.78], Bhopal: [23.26, 77.41], Kochi: [9.93, 76.27],
  Guwahati: [26.14, 91.74], Patna: [25.59, 85.14], Bhubaneswar: [20.3, 85.82], Nagpur: [21.15, 79.09],
  Coimbatore: [11.02, 76.96], Visakhapatnam: [17.69, 83.22],
};

export const PLANTABLE_CITIES = Object.keys(CITY).sort();

/** Coarse outline of India as [lon, lat] points. Good enough to shade a dot-matrix map, not for navigation. */
export const INDIA_OUTLINE: [number, number][] = [
  [74.5, 37], [77, 35.5], [79, 32.5], [79, 30], [81, 30], [80, 28.5], [84, 27.5], [88, 27], [88.5, 28], [92, 28],
  [95, 28.5], [97, 28], [95.5, 26], [94.5, 24], [93, 22], [92, 24], [91, 25], [89.5, 26], [88.5, 24], [89, 22],
  [87, 21.5], [86.5, 20], [85, 19.5], [82.5, 17], [80.5, 15.5], [80, 13], [79.8, 10.5], [78, 8.5], [77.5, 8],
  [76.5, 9.5], [75, 12], [74, 15], [73, 17.5], [72.8, 20], [72.5, 21.5], [70, 21], [69, 22.5], [70.5, 23.5],
  [68.5, 23.5], [71, 25], [70, 27], [72, 28.5], [74, 31], [74.5, 34],
];

/** Ray-casting point-in-polygon on (lon, lat). */
export function insideIndia(lat: number, lon: number): boolean {
  let inside = false;
  const p = INDIA_OUTLINE;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, yi] = p[i];
    const [xj, yj] = p[j];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Sphere position for lat/lon at radius r. */
export function latLonToXYZ(lat: number, lon: number, r: number): [number, number, number] {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((lon + 180) * Math.PI) / 180;
  return [-r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta)];
}

/** Rotation of the globe group (y, x) that brings a city to face the camera. */
export function focusRotation(lat: number, lon: number): { y: number; x: number } {
  const [x, , z] = latLonToXYZ(lat, lon, 1);
  return { y: Math.atan2(-x, z), x: ((lat * Math.PI) / 180) * 0.95 };
}
