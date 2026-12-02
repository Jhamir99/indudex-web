// Kilometres between two points on the globe, by the haversine formula (a sphere of 6,371 km: within half a percent
// of the real distance, plenty for "25 km around a town"). The legacy's app/lib/distance.ts.
const radians = (degrees: number) => (degrees * Math.PI) / 180;

export function distanceKm(
  [lat1, lon1]: readonly [number, number],
  [lat2, lon2]: readonly [number, number],
): number {
  const a =
    Math.sin(radians(lat2 - lat1) / 2) ** 2 +
    Math.cos(radians(lat1)) *
      Math.cos(radians(lat2)) *
      Math.sin(radians(lon2 - lon1) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(a));
}
