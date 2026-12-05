const EARTH_RADIUS_KM = 6371;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Computes road-adjusted distance (km) and estimated travel duration (minutes)
 * using Haversine distance multiplied by a 1.3x urban road factor.
 */
export function calculateRouteMetrics(
  pickupLat: number,
  pickupLng: number,
  dropLat: number,
  dropLng: number
): { distanceKm: number; durationMin: number } {
  const dLat = toRad(dropLat - pickupLat);
  const dLng = toRad(dropLng - pickupLng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(pickupLat)) * Math.cos(toRad(dropLat)) * Math.sin(dLng / 2) ** 2;
  const straightKm = 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(a)));
  const distanceKm = Math.max(0.8, Number((straightKm * 1.3).toFixed(2)));
  const durationMin = Math.max(3, Math.round((distanceKm / 24) * 60));
  return { distanceKm, durationMin };
}

export function generateCode(prefix: string): string {
  const num = Math.floor(100000 + Math.random() * 900000);
  return `${prefix}${num}`;
}

export function generateStartOtp(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export function generateReferralCode(nameOrPhone: string): string {
  const base = nameOrPhone.replace(/[^a-zA-Z0-9]/g, '').slice(-4).toUpperCase() || 'BAC';
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `BAC${base}${rand}`;
}
