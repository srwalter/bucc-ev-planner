const MILES_PER_DEG_LAT = 69;

export function circlePolygon(
  longitude: number,
  latitude: number,
  radiusMiles: number,
  steps = 64,
): GeoJSON.Polygon {
  const coordinates: [number, number][] = [];
  const latRad = latitude * (Math.PI / 180);
  const milesPerDegLon = MILES_PER_DEG_LAT * Math.cos(latRad);

  for (let i = 0; i <= steps; i++) {
    const bearing = (i / steps) * 2 * Math.PI;
    const dLat = (radiusMiles / MILES_PER_DEG_LAT) * Math.cos(bearing);
    const dLon = (radiusMiles / milesPerDegLon) * Math.sin(bearing);
    coordinates.push([longitude + dLon, latitude + dLat]);
  }

  return {
    type: "Polygon",
    coordinates: [coordinates],
  };
}