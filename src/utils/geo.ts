// Geolocation Haversine Distance Utility
// Path: src/utils/geo.ts

interface Coordinates {
  latitude: number;
  longitude: number;
}

/**
 * Calculates the geodetic distance in meters between two points on the Earth's surface
 * using the high-accuracy Haversine formula.
 * @param point1 Coordinates of first point (lat/lng)
 * @param point2 Coordinates of second point (lat/lng)
 * @returns Geodetic distance in meters
 */
export function calculateHaversineDistance(point1: Coordinates, point2: Coordinates): number {
  const EARTH_RADIUS_METERS = 6371000; // Mean Earth radius in meters

  const lat1Rad = (point1.latitude * Math.PI) / 180;
  const lat2Rad = (point2.latitude * Math.PI) / 180;
  
  const dLatRad = ((point2.latitude - point1.latitude) * Math.PI) / 180;
  const dLngRad = ((point2.longitude - point1.longitude) * Math.PI) / 180;

  // Haversine formula computation
  const a =
    Math.sin(dLatRad / 2) * Math.sin(dLatRad / 2) +
    Math.cos(lat1Rad) *
      Math.cos(lat2Rad) *
      Math.sin(dLngRad / 2) *
      Math.sin(dLngRad / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return EARTH_RADIUS_METERS * c;
}
