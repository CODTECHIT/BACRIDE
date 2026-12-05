import { redis } from '../config/redis.js';

const RIDER_GEO_KEY = 'riders:geo';

export interface NearbyRider {
  riderId: string;
  distanceKm: number;
  lat: number;
  lng: number;
  heading: number;
  vehicleType: string;
}

export async function updateRiderGeoLocation(
  riderId: string,
  lat: number,
  lng: number,
  heading = 0,
  vehicleType = 'BIKE'
) {
  await redis.geoadd(RIDER_GEO_KEY, lng, lat, riderId);
  await redis.hset(`rider:meta:${riderId}`, {
    lat: String(lat),
    lng: String(lng),
    heading: String(heading),
    vehicleType,
    updatedAt: String(Date.now()),
  });
  await redis.expire(`rider:meta:${riderId}`, 120);
}

export async function removeRiderGeoLocation(riderId: string) {
  await redis.zrem(RIDER_GEO_KEY, riderId);
  await redis.del(`rider:meta:${riderId}`);
}

export async function findNearbyRiders(
  lat: number,
  lng: number,
  radiusKm = 5,
  limit = 15
): Promise<NearbyRider[]> {
  const raw = (await redis.georadius(
    RIDER_GEO_KEY,
    lng,
    lat,
    radiusKm,
    'km',
    'WITHDIST',
    'WITHCOORD',
    'ASC',
    'COUNT',
    limit
  )) as [string, string, [string, string]][];

  if (!raw || raw.length === 0) return [];

  const results: NearbyRider[] = [];
  for (const [riderId, distStr, coords] of raw) {
    const meta = await redis.hgetall(`rider:meta:${riderId}`);
    if (!meta || !meta.updatedAt) {
      // Stale geo entry, clean up
      await redis.zrem(RIDER_GEO_KEY, riderId);
      continue;
    }
    results.push({
      riderId,
      distanceKm: Number(Number(distStr).toFixed(2)),
      lng: Number(coords[0]),
      lat: Number(coords[1]),
      heading: Number(meta.heading || 0),
      vehicleType: meta.vehicleType || 'BIKE',
    });
  }

  return results;
}

export async function acquireTripLock(tripId: string, riderId: string): Promise<boolean> {
  const res = await redis.set(`trip:lock:${tripId}`, riderId, 'EX', 15, 'NX');
  return res === 'OK';
}

export async function releaseTripLock(tripId: string) {
  await redis.del(`trip:lock:${tripId}`);
}
