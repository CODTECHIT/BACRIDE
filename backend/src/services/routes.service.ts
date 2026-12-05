import { env } from '../config/env.js';
import { calculateRouteMetrics } from '../utils/geo.js';

export type GoogleTravelMode = 'TWO_WHEELER' | 'DRIVE';

export interface RouteResult {
  travelMode: GoogleTravelMode;
  distanceKm: number;
  durationMin: number;
  polyline: [number, number][];
}

export function getTravelModeForVehicle(vehicleType?: string): GoogleTravelMode {
  const vt = (vehicleType || '').toUpperCase();
  if (vt === 'BIKE' || vt === 'SCOOTY' || vt === 'BIKE_LITE') {
    return 'TWO_WHEELER';
  }
  return 'DRIVE';
}

export function decodePolyline(encoded: string): [number, number][] {
  const points: [number, number][] = [];
  let index = 0;
  let lat = 0;
  let lng = 0;
  while (index < encoded.length) {
    let shift = 0;
    let result = 0;
    let byte: number;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    lat += result & 1 ? ~(result >> 1) : result >> 1;

    shift = 0;
    result = 0;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    lng += result & 1 ? ~(result >> 1) : result >> 1;

    points.push([lat / 1e5, lng / 1e5]);
  }
  return points;
}

export async function fetchGoogleRoute(
  originLat: number,
  originLng: number,
  destLat: number,
  destLng: number,
  travelMode: GoogleTravelMode
): Promise<RouteResult> {
  if (env.GOOGLE_MAPS_API_KEY) {
    try {
      const routesRes = await fetch(
        'https://routes.googleapis.com/directions/v2:computeRoutes',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': env.GOOGLE_MAPS_API_KEY,
            'X-Goog-FieldMask':
              'routes.duration,routes.distanceMeters,routes.polyline.encodedPolyline',
          },
          body: JSON.stringify({
            origin: { location: { latLng: { latitude: originLat, longitude: originLng } } },
            destination: { location: { latLng: { latitude: destLat, longitude: destLng } } },
            travelMode,
          }),
        }
      );

      if (routesRes.ok) {
        const data = (await routesRes.json()) as {
          routes?: {
            distanceMeters?: number;
            duration?: string;
            polyline?: { encodedPolyline?: string };
          }[];
        };
        const r = data.routes?.[0];
        if (r?.distanceMeters !== undefined) {
          const seconds = Number(String(r.duration || '300s').replace('s', '')) || 300;
          return {
            travelMode,
            distanceKm: Number((r.distanceMeters / 1000).toFixed(2)),
            durationMin: Math.max(1, Math.round(seconds / 60)),
            polyline: r.polyline?.encodedPolyline ? decodePolyline(r.polyline.encodedPolyline) : [],
          };
        }
      }
    } catch {
      // fall through to Haversine fallback
    }
  }

  const fallback = calculateRouteMetrics(originLat, originLng, destLat, destLng);
  return {
    travelMode,
    distanceKm: fallback.distanceKm,
    durationMin: fallback.durationMin,
    polyline: [
      [originLat, originLng],
      [destLat, destLng],
    ],
  };
}
